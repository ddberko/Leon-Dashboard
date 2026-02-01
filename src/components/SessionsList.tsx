import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { UserIcon, BrainIcon, ClockIcon } from 'lucide-react';

interface Session {
  key: string;
  kind: string;
  age: string;
  model: string;
  tokens: {
    used: number;
    limit: number;
    percentage: number;
  };
  lastMessage?: string;
  status: 'active' | 'idle' | 'failed';
}

interface SessionsListProps {
  sessions: Session[];
}

export function SessionsList({ sessions }: SessionsListProps) {
  if (sessions.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <UserIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>Aucune session active</p>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500';
      case 'idle':
        return 'bg-yellow-500';
      case 'failed':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'active':
        return 'default';
      case 'idle':
        return 'secondary';
      case 'failed':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  return (
    <div className="space-y-4">
      {sessions.map((session) => (
        <div key={session.key} className="border rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`w-2 h-2 rounded-full ${getStatusColor(session.status)}`} />
              <div>
                <h4 className="font-medium">{session.key}</h4>
                <p className="text-sm text-muted-foreground">{session.kind}</p>
              </div>
            </div>
            <Badge variant={getStatusBadgeVariant(session.status)}>
              {session.status}
            </Badge>
          </div>

          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-1">
                <BrainIcon className="w-4 h-4" />
                <span className="text-muted-foreground">{session.model.split('/').pop()}</span>
              </div>
              <div className="flex items-center space-x-1">
                <ClockIcon className="w-4 h-4" />
                <span className="text-muted-foreground">{session.age}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Tokens utilisés</span>
              <span>{session.tokens.used.toLocaleString()} / {session.tokens.limit.toLocaleString()}</span>
            </div>
            <Progress value={session.tokens.percentage} className="h-2" />
            <p className="text-xs text-muted-foreground">{session.tokens.percentage}% du contexte utilisé</p>
          </div>

          {session.lastMessage && (
            <div className="pt-2 border-t">
              <p className="text-sm text-muted-foreground">
                <span className="font-medium">Dernier message:</span> {session.lastMessage}
              </p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}