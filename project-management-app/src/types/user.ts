export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: 'admin' | 'member' | 'viewer';
  createdAt: string;
}

export interface UserProfile extends User {
  bio?: string;
  department?: string;
}
