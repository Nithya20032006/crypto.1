import { Bell, BellOff, BellRing, Check, X, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNotificationPermission } from '@/hooks/useNotificationPermission';
import { useSoundAlerts } from '@/hooks/useSoundAlerts';
import { toast } from 'sonner';

interface NotificationSettingsProps {
  onSoundAlertChange?: (playSound: (direction: 'above' | 'below') => void) => void;
}

const NotificationSettings = ({ onSoundAlertChange }: NotificationSettingsProps) => {
  const { permission, isSupported, isGranted, isDenied, requestPermission, sendNotification } = useNotificationPermission();
  const { isEnabled: isSoundEnabled, toggleEnabled: toggleSound, playTestSound, playAlertSound } = useSoundAlerts();

  // Notify parent of sound alert function when sound is enabled
  const handleToggleSound = () => {
    toggleSound();
    if (!isSoundEnabled) {
      toast.success('Sound alerts enabled!');
      // Play test sound on enable
      playTestSound('up');
    } else {
      toast.info('Sound alerts disabled');
    }
  };

  const handleTestSound = (type: 'up' | 'down') => {
    playTestSound(type);
    toast.success(`Playing ${type === 'up' ? 'price up' : 'price down'} sound`);
  };

  const handleEnableNotifications = async () => {
    const granted = await requestPermission();
    if (granted) {
      toast.success('Notifications enabled!');
      sendNotification('🔔 Notifications Enabled', {
        body: 'You will now receive price alerts even when this tab is in the background.',
      });
    } else {
      toast.error('Notification permission denied. Enable it in your browser settings.');
    }
  };

  const handleTestNotification = () => {
    const success = sendNotification('🧪 Test Notification', {
      body: 'This is a test notification. Price alerts will look like this!',
    });
    if (success) {
      toast.success('Test notification sent!');
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Sound Alerts Section */}
      <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-secondary/30">
        <div className="flex items-center gap-2">
          {isSoundEnabled ? (
            <Volume2 className="w-4 h-4 text-chart-2" />
          ) : (
            <VolumeX className="w-4 h-4 text-muted-foreground" />
          )}
          <div>
            <p className="text-sm font-medium">Sound Alerts</p>
            <p className="text-xs text-muted-foreground">
              {isSoundEnabled ? 'Audio plays when price triggers' : 'No sound on triggers'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isSoundEnabled && (
            <div className="flex gap-1">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => handleTestSound('up')} 
                className="text-xs h-7 px-2"
                title="Test price up sound"
              >
                ↑
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => handleTestSound('down')} 
                className="text-xs h-7 px-2"
                title="Test price down sound"
              >
                ↓
              </Button>
            </div>
          )}
          <Button 
            variant={isSoundEnabled ? "secondary" : "outline"} 
            size="sm" 
            onClick={handleToggleSound}
            className="gap-1"
          >
            {isSoundEnabled ? (
              <>
                <Check className="w-3 h-3" />
                On
              </>
            ) : (
              'Enable'
            )}
          </Button>
        </div>
      </div>

      {/* Browser Notifications Section */}
      <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-secondary/30">
        <div className="flex items-center gap-2">
          {!isSupported ? (
            <BellOff className="w-4 h-4 text-muted-foreground" />
          ) : isDenied ? (
            <X className="w-4 h-4 text-destructive" />
          ) : isGranted ? (
            <BellRing className="w-4 h-4 text-chart-2" />
          ) : (
            <Bell className="w-4 h-4 text-muted-foreground" />
          )}
          <div>
            <p className="text-sm font-medium">Browser Notifications</p>
            <p className="text-xs text-muted-foreground">
              {!isSupported 
                ? 'Not supported in this browser'
                : isDenied 
                ? 'Blocked - enable in browser settings'
                : isGranted 
                ? 'Active - alerts work in background'
                : 'Get alerts even when tab is hidden'
              }
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isSupported && !isDenied && (
            isGranted ? (
              <Button variant="ghost" size="sm" onClick={handleTestNotification} className="text-xs h-7">
                Test
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={handleEnableNotifications}>
                Enable
              </Button>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationSettings;
