import { prisma } from "@/lib/db";

export type SchoolStream = {
  id: string;
  classLevel: string;
  name: string;
};

const SETTING_KEY = "school_streams";

export async function getSchoolStreams(): Promise<SchoolStream[]> {
  const setting = await prisma.schoolSetting.findUnique({ where: { key: SETTING_KEY } });
  if (!setting?.value) return [];
  try {
    const parsed = JSON.parse(setting.value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is SchoolStream =>
      item && typeof item.id === "string" &&
      typeof item.classLevel === "string" &&
      typeof item.name === "string"
    ).sort((a, b) => a.classLevel.localeCompare(b.classLevel) || a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

export async function saveSchoolStreams(streams: SchoolStream[]) {
  await prisma.schoolSetting.upsert({
    where: { key: SETTING_KEY },
    create: { key: SETTING_KEY, value: JSON.stringify(streams) },
    update: { value: JSON.stringify(streams) },
  });
}

export async function isConfiguredStream(classLevel: string, streamName: string) {
  if (!streamName) return true;
  const streams = await getSchoolStreams();
  return streams.some((stream) => stream.classLevel === classLevel && stream.name === streamName);
}
