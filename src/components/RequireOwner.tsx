import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

interface RequireOwnerProps {
  children: JSX.Element;
}

export default function RequireOwner({ children }: RequireOwnerProps) {
  const { currentUser } = useAuth();

  if (currentUser === undefined) return null;
  if (!currentUser || currentUser.role !== 'owner') {
    return <Navigate to="/" replace />;
  }

  return children;
}
