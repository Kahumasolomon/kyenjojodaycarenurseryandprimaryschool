import QRCode from "qrcode";

export async function generateQRCode(text: string): Promise<string> {
  try {
    return await QRCode.toDataURL(text, {
      margin: 1,
      width: 250,
      color: {
        dark: "#1B4332", // School Primary Green
        light: "#FFFFFF"
      }
    });
  } catch (err) {
    throw new Error("Could not generate QR code");
  }
}