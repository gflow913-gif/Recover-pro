
import { promises as fs } from 'fs';
import path from 'path';

const STORAGE_DIR = path.join(process.cwd(), 'server', 'storage');
const BANNED_USERS_FILE = path.join(STORAGE_DIR, 'banned-users.json');

export interface StoredBannedUser {
  id: string;
  username: string;
  reason: string | null;
  unbannedAt: string;
}

export class FileStorage {
  private async ensureStorageDir(): Promise<void> {
    try {
      await fs.access(STORAGE_DIR);
    } catch {
      await fs.mkdir(STORAGE_DIR, { recursive: true });
    }
  }

  async saveBannedUsers(users: StoredBannedUser[]): Promise<void> {
    await this.ensureStorageDir();
    await fs.writeFile(BANNED_USERS_FILE, JSON.stringify(users, null, 2));
  }

  async loadBannedUsers(): Promise<StoredBannedUser[]> {
    try {
      const data = await fs.readFile(BANNED_USERS_FILE, 'utf-8');
      return JSON.parse(data);
    } catch {
      return [];
    }
  }
}

export const fileStorage = new FileStorage();
