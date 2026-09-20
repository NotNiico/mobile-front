import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../theme';
import AppText from './AppText';

const TICK_MS = 30_000;

function remainingLabel(msLeft: number): string {
  if (msLeft <= 0) return 'Terminando';

  const minutes = Math.ceil(msLeft / 60_000);
  if (minutes < 60) return `Quedan ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `Quedan ${hours} h` : `Quedan ${hours} h ${rest} min`;
}

export default function ReservationProgress({
  startTime, endTime, tone,
}: {
  startTime: string;
  endTime: string;
  tone: string;
}) {
  const theme = useTheme();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, []);

  const start = new Date(startTime).getTime();
  const end = new Date(endTime).getTime();
  const span = end - start;

  if (!Number.isFinite(span) || span <= 0) return null;

  const progress = Math.min(1, Math.max(0, (now - start) / span));

  return (
    <View style={s.wrap}>
      <View style={[s.track, { backgroundColor: alpha(tone, 0.15), borderRadius: theme.radii.pill }]}>
        <View style={[s.fill, { flex: progress, backgroundColor: tone, borderRadius: theme.radii.pill }]} />
        <View style={{ flex: 1 - progress }} />
      </View>
      <AppText variant="label" weight="regular" color="textSecondary">
        {remainingLabel(end - now)}
      </AppText>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 6, marginTop: 4 },
  track: { flexDirection: 'row', height: 6, overflow: 'hidden' },
  fill: { height: '100%' },
});
