import { View } from 'react-native';
import { Button } from './Button';
import { IconTile } from './IconTile';
import { Text } from './Text';

/** A failed load: what happened, and a way to try again. */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 32, paddingHorizontal: 24, gap: 12 }}>
      <IconTile name="cloud-offline-outline" tone="danger" size={52} />
      <Text variant="heading" align="center">
        Bilgiler yüklenemedi
      </Text>
      <Text tone="muted" align="center">
        {error instanceof Error ? error.message : 'İnternet bağlantınızı kontrol edin.'}
      </Text>
      <Button label="Tekrar dene" variant="secondary" icon="refresh" onPress={onRetry} />
    </View>
  );
}
