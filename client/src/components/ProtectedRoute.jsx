import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Card, EmptyState, LoadingState } from './UI.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function ProtectedRoute({ children, roles }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container">
        <Card>
          <LoadingState title="Checking session..." description="Verifying your access token." />
        </Card>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="container" style={{ maxWidth: '560px' }}>
        <Card>
          <EmptyState
            title="Sign in required"
            description="Please sign in with a registered account to access this screen."
            action={
              <Link to="/login" state={{ from: location }} className="btn btn-primary btn-sm">
                Go to Sign In
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  if (Array.isArray(roles) && roles.length > 0 && !roles.includes(user.role)) {
    return (
      <div className="container" style={{ maxWidth: '560px' }}>
        <Card>
          <EmptyState
            title="Access restricted"
            description={`This page requires ${roles.join(' or ')} permissions. You are signed in as ${user.role}.`}
            action={
              <Link to="/" className="btn btn-secondary btn-sm">
                Back to Home
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;
