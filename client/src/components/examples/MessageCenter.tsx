import MessageCenter from '../MessageCenter';
import { useState } from 'react';

// TODO: remove mock functionality
const mockTargetUsers = [
  '123456789012345678',
  '987654321098765432',
  '456789123456789123'
];

export default function MessageCenterExample() {
  const [targetUsers, setTargetUsers] = useState<string[]>(mockTargetUsers);

  const handleSendMessage = (message: string, subject: string) => {
    console.log('Sending message:', { message, subject, to: targetUsers });
    setTargetUsers([]); // Clear recipients after sending
  };

  const handleRemoveUser = (userId: string) => {
    setTargetUsers(prev => prev.filter(id => id !== userId));
  };

  const handleClearUsers = () => {
    setTargetUsers([]);
  };

  return (
    <MessageCenter
      targetUsers={targetUsers}
      onSendMessage={handleSendMessage}
      onRemoveUser={handleRemoveUser}
      onClearUsers={handleClearUsers}
    />
  );
}