import path from "path";
import { promises as fs, createWriteStream } from "fs";
import archiver from "archiver";
import { db } from "~/server/lib/db";
import extract from "extract-zip";
import { getUuid } from "~/server/utils/get-uuid";
import type { BrowserSession } from "@prisma/client";

const BASE_DATA_DIR = path.join(process.cwd(), "tmp/data");
const USER_DATA_PREFIX = "user-data";
const TEMP_DATA_PREFIX = "temp";

export const getUserDataDirectory = (userId: string) =>
  path.join(BASE_DATA_DIR, `${USER_DATA_PREFIX}-${userId}`);

const getTempDataDirectory = () =>
  path.join(BASE_DATA_DIR, `${TEMP_DATA_PREFIX}-${getUuid()}`);

export const saveUserDataDirToUserSession = async (userId: string) => {
  const tempDataDir = getTempDataDirectory();

  await fs.mkdir(tempDataDir, { recursive: true });
  const zipPath = path.join(tempDataDir, `${getUuid()}.zip`);

  // Takes the data from the user data dir and saves it to a zip file
  await new Promise<void>((resolve, reject) => {
    const output = createWriteStream(zipPath);
    const archive = archiver("zip", { zlib: { level: 9 } });

    output.on("close", () => resolve());
    archive.on("error", (err) => reject(err));

    archive.pipe(output);
    archive.directory(getUserDataDirectory(userId), false);
    archive.finalize();
  });

  // Read the zip file as buffer
  const zipBuffer = await fs.readFile(zipPath);

  // Save to database - update existing property with session data
  await db.browserSession.upsert({
    where: { userId },
    create: {
      userId,
      sessionData: zipBuffer,
    },
    update: {
      sessionData: zipBuffer,
    },
  });

  // Clean up temp file
  await fs.unlink(zipPath);
};

export const loadSessionIntoMemory = async (
  userId: string,
  sessionData: BrowserSession["sessionData"],
) => {
  const tempDataDir = getTempDataDirectory();
  const userDataDir = getUserDataDirectory(userId);
  await fs.mkdir(tempDataDir, { recursive: true });

  const zipPath = path.join(tempDataDir, `${getUuid()}.zip`);
  await fs.writeFile(zipPath, sessionData);

  try {
    await fs.rm(userDataDir, { recursive: true, force: true });
  } catch {
    // Directory might not exist, that's fine
  }

  // Extract zip to userDataDir
  await extract(zipPath, { dir: userDataDir });

  // Clean up temp file
  await fs.unlink(zipPath);

  return userDataDir;
};

export const getLaunchOptions = (userId: string) => {
  return {
    headless: false,
    userDataDir: getUserDataDirectory(userId),
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
    ],
  };
};