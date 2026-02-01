import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { InfoIcon, AlertTriangleIcon, AlertCircleIcon, BugIcon } from 'lucide-react';

interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  source: string;
  message: string;
  details?: any;
}

interface LogsListProps {
  logs: LogEntry[];
}

export function LogsList({ logs }: LogsListProps) {
  if (logs.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <InfoIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>Aucun log disponible</p>
      </div>
    );
  }

  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'info':
        return <InfoIcon className="w-4 h-4 text-blue-500" />;
      case 'warn':
        return <AlertTriangleIcon className="w-4 h-4 text-yellow-500" />;
      case 'error':
        return <AlertCircleIcon className="w-4 h-4 text-red-500" />;
      case 'debug':
        return <BugIcon className="w-4 h-4 text-gray-500" />;
      default:
        return <InfoIcon className="w-4 h-4" />;
    }
  };

  const getLevelBadgeVariant = (level: string) => {
    switch (level) {
      case 'info':
        return 'default';
      case 'warn':
        return 'secondary';
      case 'error':
        return 'destructive';
      case 'debug':
        return 'outline';
      default:
        return 'outline';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatRelativeTime = (timestamp: string) => {
    const now = Date.now();
    const logTime = new Date(timestamp).getTime();
    const diffMs = now - logTime;
    const diffSeconds = Math.floor(diffMs / 1000);
    const diffMinutes = Math.floor(diffSeconds / 60);

    if (diffSeconds < 60) {
      return `il y a ${diffSeconds}s`;
    } else if (diffMinutes < 60) {
      return `il y a ${diffMinutes}min`;
    } else {
      return formatTimestamp(timestamp);
    }
  };

  return (
    <ScrollArea className="h-[400px]">
      <div className="space-y-2">
        {logs.map((log) => (
          <div key={log.id} className="border rounded-lg p-3 hover:bg-muted/50 transition-colors">
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-3 flex-1">
                {getLevelIcon(log.level)}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    <Badge variant={getLevelBadgeVariant(log.level)} className="text-xs">
                      {log.level.toUpperCase()}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {log.source}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium mb-1">{log.message}</p>
                  {log.details && (
                    <details className="text-xs text-muted-foreground">
                      <summary className="cursor-pointer">Détails</summary>
                      <pre className="mt-1 p-2 bg-muted rounded text-xs overflow-x-auto">
                        {JSON.stringify(log.details, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              </div>
              <div className="text-xs text-muted-foreground ml-4 whitespace-nowrap">
                {formatRelativeTime(log.timestamp)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}