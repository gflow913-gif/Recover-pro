import UserTable from '../UserTable';
import { useState } from 'react';

// TODO: remove mock functionality 
const mockUsers = [
  {
    id: '123456789012345678',
    username: 'john_doe',
    discriminator: '1234',
    avatar: undefined,
    roles: ['Member', 'Verified'],
    joinedAt: '2 months ago',
    status: 'active' as const
  },
  {
    id: '987654321098765432',
    username: 'jane_smith',
    discriminator: '5678',
    avatar: undefined,
    roles: ['Admin', 'Moderator'],
    joinedAt: '6 months ago',
    status: 'active' as const
  },
  {
    id: '456789123456789123',
    username: 'banned_user',
    discriminator: '9999',
    avatar: undefined,
    roles: ['Member'],
    joinedAt: '1 week ago',
    status: 'banned' as const
  }
];

export default function UserTableExample() {
  const [users, setUsers] = useState(mockUsers);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

  const handleBanUser = (userId: string) => {
    setUsers(prev => prev.map(user => 
      user.id === userId ? { ...user, status: 'banned' as const } : user
    ));
  };

  const handleBanAll = () => {
    setUsers(prev => prev.map(user => ({ ...user, status: 'banned' as const })));
  };

  const handleSelectionChange = (userId: string, selected: boolean) => {
    setSelectedUsers(prev => 
      selected 
        ? [...prev, userId]
        : prev.filter(id => id !== userId)
    );
  };

  return (
    <UserTable
      users={users}
      onBanUser={handleBanUser}
      onBanAll={handleBanAll}
      onMessageUser={(userId) => console.log('Message user:', userId)}
      selectedUsers={selectedUsers}
      onSelectionChange={handleSelectionChange}
    />
  );
}