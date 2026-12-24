import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, View, type StyleProp, type ViewStyle } from 'react-native';
import { useAppTheme } from '@/theme/theme';
import { palette, radius } from '@/theme/tokens';
import { useOnHero } from './Aurora';
import { Icon, type IconName } from './Icon';
import { ScalePressable } from './Pressable';
import { Text } from './Text';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'lime';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  size?: 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
  full?: boolean;
}

export function Button({ label, onPress, variant = 'primary', icon, loading, disabled, size = 'md', style, full }: ButtonProps) {
  const { colors } = useAppTheme();
  const height = size === 'lg' ? 60 : 50;
  const fg =
    variant === 'primary' ? '#FFFFFF' : variant === 'lime' ? palette.ink : variant === 'danger' ? colors.danger : variant === 'ghost' ? colors.primaryText : colors.text;
  const content = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height, paddingHorizontal: 20 }}>
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Icon name={icon} size={19} color={fg} /> : null}
      <Text variant="bodyStrong" color={fg} weight="bold">
        {label}
      </Text>
    </View>
  );
  const shell: ViewStyle = {
    borderRadius: radius.pill,
    overflow: 'hidden',
    opacity: disabled ? 0.5 : 1,
    alignSelf: full ? 'stretch' : 'auto',
  };
  return (
    <ScalePressable
      onPress={disabled || loading ? undefined : onPress}
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading }}
      style={[
        shell,
        variant === 'primary' && {
          boxShadow: '0px 8px 20px rgba(107, 70, 255, 0.32)',
          overflow: 'visible',
        },
        style,
      ]}
    >
      {variant === 'primary' ? (
        <LinearGradient colors={colors.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: radius.pill }}>
          {content}
        </LinearGradient>
      ) : (
        <View
          style={{
            borderRadius: radius.pill,
            backgroundColor: variant === 'secondary' ? colors.cardMuted : variant === 'lime' ? palette.lime : variant === 'danger' ? colors.dangerSoft : 'transparent',
          }}
        >
          {content}
        </View>
      )}
    </ScalePressable>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  tone = 'default',
  size = 46,
}: {
  icon: IconName;
  onPress?: () => void;
  label: string;
  tone?: 'default' | 'primary';
  size?: number;
}) {
  const { colors } = useAppTheme();
  const glass = useOnHero();
  return (
    <ScalePressable
      onPress={onPress}
      scaleTo={0.88}
      accessibilityLabel={label}
      hitSlop={6}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: glass ? 'rgba(255,255,255,0.16)' : tone === 'primary' ? colors.primary : colors.card,
        boxShadow: glass || tone === 'primary' ? undefined : colors.shadow,
      }}
    >
      <Icon name={icon} size={20} color={glass || tone === 'primary' ? '#FFFFFF' : colors.text} />
    </ScalePressable>
  );
}
