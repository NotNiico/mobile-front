import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import MyReservationsScreen from '../screens/reservations/MyReservationsScreen';
import ReservationDetailScreen from '../screens/reservations/ReservationDetailScreen';
import SpacesListScreen from '../screens/spaces/SpacesListScreen';
import SpaceDetailScreen from '../screens/spaces/SpaceDetailScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';

export type ReservationsStackParamList = {
  MyReservations: undefined;
  ReservationDetail: { reservationId: number };
};

export type SpacesStackParamList = {
  SpacesList: undefined;
  SpaceDetail: { spaceId: number };
};

export type MainTabsParamList = {
  ReservationsTab: undefined;
  SpacesTab: undefined;
  ProfileTab: undefined;
};

const Tab = createBottomTabNavigator<MainTabsParamList>();
const ReservationsStack = createNativeStackNavigator<ReservationsStackParamList>();
const SpacesStack = createNativeStackNavigator<SpacesStackParamList>();

function ReservationsNavigator() {
  return (
    <ReservationsStack.Navigator>
      <ReservationsStack.Screen name="MyReservations" component={MyReservationsScreen} options={{ title: 'Mis reservas' }} />
      <ReservationsStack.Screen name="ReservationDetail" component={ReservationDetailScreen} options={{ title: 'Detalle' }} />
    </ReservationsStack.Navigator>
  );
}

function SpacesNavigator() {
  return (
    <SpacesStack.Navigator>
      <SpacesStack.Screen name="SpacesList" component={SpacesListScreen} options={{ title: 'Espacios' }} />
      <SpacesStack.Screen name="SpaceDetail" component={SpaceDetailScreen} options={{ title: 'Detalle del espacio' }} />
    </SpacesStack.Navigator>
  );
}

export default function MainTabs() {
  return (
    <Tab.Navigator>
      <Tab.Screen name="ReservationsTab" component={ReservationsNavigator} options={{ headerShown: false, title: 'Mis Reservas' }} />
      <Tab.Screen name="SpacesTab" component={SpacesNavigator} options={{ headerShown: false, title: 'Explorar' }} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Perfil' }} />
    </Tab.Navigator>
  );
}
