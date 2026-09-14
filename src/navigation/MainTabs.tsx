import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import { stackScreenOptions } from '../theme/navigation';

import HomeScreen from '../screens/home/HomeScreen';
import ExploreListScreen from '../screens/spaces/ExploreListScreen';
import SpaceDetailScreen from '../screens/spaces/SpaceDetailScreen';
import ResourceDetailScreen from '../screens/spaces/ResourceDetailScreen';
import MyReservationsScreen from '../screens/reservations/MyReservationsScreen';
import ReservationDetailScreen from '../screens/reservations/ReservationDetailScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';

export type HomeStackParamList = {
  Home: undefined;
};

export type ExploreTab = 'spaces' | 'resources';

export type SpacesStackParamList = {
  SpacesList: { tab?: ExploreTab } | undefined;
  SpaceDetail: { spaceId: number };
  ResourceDetail: { resourceId: number };
};

export type ReservationsStackParamList = {
  MyReservations: undefined;
  ReservationDetail: { reservationId: number };
};

export type MainTabsParamList = {
  HomeTab: undefined;
  SpacesTab: undefined;
  ReservationsTab: undefined;
  ProfileTab: undefined;
};

const Tab = createBottomTabNavigator<MainTabsParamList>();
const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const SpacesStack = createNativeStackNavigator<SpacesStackParamList>();
const ReservationsStack = createNativeStackNavigator<ReservationsStackParamList>();

function HomeNavigator() {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen name="Home" component={HomeScreen} />
    </HomeStack.Navigator>
  );
}

function SpacesNavigator() {
  const theme = useTheme();
  return (
    <SpacesStack.Navigator screenOptions={stackScreenOptions(theme)}>
      <SpacesStack.Screen name="SpacesList" component={ExploreListScreen} options={{ headerShown: false }} />
      <SpacesStack.Screen name="SpaceDetail" component={SpaceDetailScreen} options={{ title: 'Detalle del espacio', headerBackTitle: 'Explorar' }} />
      <SpacesStack.Screen name="ResourceDetail" component={ResourceDetailScreen} options={{ title: 'Detalle del recurso', headerBackTitle: 'Explorar' }} />
    </SpacesStack.Navigator>
  );
}

function ReservationsNavigator() {
  const theme = useTheme();
  return (
    <ReservationsStack.Navigator screenOptions={{ ...stackScreenOptions(theme), headerShown: false }}>
      <ReservationsStack.Screen name="MyReservations" component={MyReservationsScreen} />
      <ReservationsStack.Screen
        name="ReservationDetail"
        component={ReservationDetailScreen}
        options={{ headerShown: true, title: 'Detalle', headerBackTitle: 'Volver' }}
      />
    </ReservationsStack.Navigator>
  );
}

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_ICONS: Record<string, { active: IoniconName; inactive: IoniconName }> = {
  HomeTab: { active: 'home', inactive: 'home-outline' },
  SpacesTab: { active: 'compass', inactive: 'compass-outline' },
  ReservationsTab: { active: 'calendar', inactive: 'calendar-outline' },
  ProfileTab: { active: 'person', inactive: 'person-outline' },
};

export default function MainTabs() {
  const theme = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.divider,
          height: 83,
          paddingBottom: 24,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontFamily: theme.fonts.medium, fontSize: 11 },
        tabBarIcon: ({ focused, color, size }) => {
          const icons = TAB_ICONS[route.name];
          return (
            <Ionicons
              name={focused ? icons.active : icons.inactive}
              size={size}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen name="HomeTab" component={HomeNavigator} options={{ title: 'Inicio' }} />
      <Tab.Screen name="SpacesTab" component={SpacesNavigator} options={{ title: 'Explorar' }} />
      <Tab.Screen name="ReservationsTab" component={ReservationsNavigator} options={{ title: 'Reservas' }} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Perfil' }} />
    </Tab.Navigator>
  );
}
