import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { prisma } from "../../src/lib/db";
import { canAddUserToGroup, canMessageUser } from "../../src/lib/messaging";

type RoleKey = "ADMIN" | "TEACHER" | "PARENT" | "BURSAR" | "OTHER_STAFF";
type Account = { id: string; role: string; status: string };

const accounts = {} as Record<RoleKey, Account>;

function emailFor(role: RoleKey): string {
  const value = process.env[`E2E_${role}_EMAIL`];
  assert.ok(value, `Missing E2E_${role}_EMAIL`);
  return value;
}

before(async () => {
  for (const role of ["ADMIN", "TEACHER", "PARENT", "BURSAR", "OTHER_STAFF"] as const) {
    const account = await prisma.user.findUnique({
      where: { email: emailFor(role).toLowerCase() },
      select: { id: true, role: true, status: true },
    });
    assert.ok(account, `Dedicated preview ${role} account was not found in the preview database`);
    assert.equal(account.role, role, `Preview account for ${role} has the wrong role`);
    assert.equal(account.status, "ACTIVE", `Preview account for ${role} is not active`);
    accounts[role] = account;
  }

  const teacherProfile = await prisma.teacherProfile.findUnique({
    where: { userId: accounts.TEACHER.id },
    select: { isHeadTeacher: true },
  });
  assert.ok(teacherProfile, "The dedicated Teacher account needs a teacher profile");
  assert.equal(teacherProfile.isHeadTeacher, false, "E2E_TEACHER_EMAIL must be an ordinary Teacher, not the Head Teacher");

  const guardian = await prisma.guardianProfile.findUnique({
    where: { userId: accounts.PARENT.id },
    select: { learners: { select: { learner: { select: { classLevel: true, stream: true } } } } },
  });
  assert.ok(guardian && guardian.learners.length > 0, "The dedicated Parent account must have at least one linked learner");

  const assignedTeacher = await prisma.teacherProfile.findUnique({
    where: { userId: accounts.TEACHER.id },
    include: { classTeacherAssignment: true, subjectAssignments: true },
  });
  const classAssignment = assignedTeacher?.classTeacherAssignment;
  const subjectAssignments = assignedTeacher?.subjectAssignments ?? [];
  const linkedClass = guardian.learners.some(({ learner }) =>
    (classAssignment !== null && classAssignment.classLevel === learner.classLevel &&
      (!classAssignment.stream || classAssignment.stream === learner.stream)) ||
    subjectAssignments.some((assignment) =>
      assignment.classLevel === learner.classLevel &&
      (!assignment.stream || assignment.stream === learner.stream)
    )
  );
  assert.ok(linkedClass, "The preview Parent must be linked to a learner taught by the preview Teacher so the permitted parent-teacher path is tested");
});

after(async () => {
  await prisma.$disconnect();
});

test("Admin can privately message every dedicated school role", async () => {
  for (const role of ["TEACHER", "PARENT", "BURSAR", "OTHER_STAFF"] as const) {
    assert.equal(await canMessageUser(accounts.ADMIN.id, accounts[role].id), true, `Admin -> ${role} should be permitted`);
  }
});

test("Parent messaging follows linked-family and staff restrictions", async () => {
  assert.equal(await canMessageUser(accounts.PARENT.id, accounts.ADMIN.id), true);
  assert.equal(await canMessageUser(accounts.PARENT.id, accounts.OTHER_STAFF.id), true);
  assert.equal(await canMessageUser(accounts.PARENT.id, accounts.TEACHER.id), true);
  assert.equal(await canMessageUser(accounts.PARENT.id, accounts.BURSAR.id), false);
});

test("Teacher messaging follows staff and linked-family restrictions", async () => {
  assert.equal(await canMessageUser(accounts.TEACHER.id, accounts.ADMIN.id), true);
  assert.equal(await canMessageUser(accounts.TEACHER.id, accounts.PARENT.id), true);
  assert.equal(await canMessageUser(accounts.TEACHER.id, accounts.BURSAR.id), false);
  assert.equal(await canMessageUser(accounts.TEACHER.id, accounts.OTHER_STAFF.id), false);
});

test("Bursar messaging is limited to Admin and Other Staff", async () => {
  assert.equal(await canMessageUser(accounts.BURSAR.id, accounts.ADMIN.id), true);
  assert.equal(await canMessageUser(accounts.BURSAR.id, accounts.OTHER_STAFF.id), true);
  assert.equal(await canMessageUser(accounts.BURSAR.id, accounts.PARENT.id), false);
  assert.equal(await canMessageUser(accounts.BURSAR.id, accounts.TEACHER.id), false);
});

test("Other Staff private messaging is limited to the permitted roles", async () => {
  assert.equal(await canMessageUser(accounts.OTHER_STAFF.id, accounts.ADMIN.id), true);
  assert.equal(await canMessageUser(accounts.OTHER_STAFF.id, accounts.BURSAR.id), true);
  assert.equal(await canMessageUser(accounts.OTHER_STAFF.id, accounts.PARENT.id), true);
  assert.equal(await canMessageUser(accounts.OTHER_STAFF.id, accounts.TEACHER.id), false);
});

test("Group creation is distinct from private messaging permissions", async () => {
  assert.equal(await canAddUserToGroup(accounts.ADMIN.id, accounts.OTHER_STAFF.id), true);
  assert.equal(await canAddUserToGroup(accounts.TEACHER.id, accounts.OTHER_STAFF.id), true);
  assert.equal(await canAddUserToGroup(accounts.TEACHER.id, accounts.PARENT.id), true);
  assert.equal(await canAddUserToGroup(accounts.TEACHER.id, accounts.BURSAR.id), false);
  assert.equal(await canAddUserToGroup(accounts.PARENT.id, accounts.TEACHER.id), false);
  assert.equal(await canAddUserToGroup(accounts.BURSAR.id, accounts.ADMIN.id), false);
  assert.equal(await canAddUserToGroup(accounts.OTHER_STAFF.id, accounts.ADMIN.id), false);
});
