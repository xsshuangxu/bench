import { SymbolView } from 'expo-symbols';
import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, Platform, View } from 'react-native';

import { useClientOnlyValue } from '@/components/useClientOnlyValue';
import { palette } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';

export default function TabLayout() {
  const { ready, onboardingStep, ageConfirmed, signedIn } = useApp();

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: palette.mist,
        }}>
        <ActivityIndicator color={palette.leaf} />
      </View>
    );
  }

  if (!ageConfirmed || !signedIn || onboardingStep !== 'done') {
    return <Redirect href="/onboarding/welcome" />;
  }

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: palette.leaf,
        tabBarInactiveTintColor: palette.inkMuted,
        tabBarStyle: {
          backgroundColor: palette.white,
          borderTopColor: palette.border,
          height: Platform.OS === 'web' ? 64 : Platform.OS === 'ios' ? 88 : 64,
          paddingTop: 6,
          paddingBottom: Platform.OS === 'web' ? 8 : undefined,
        },
        sceneStyle: {
          backgroundColor: palette.cream,
        },
        tabBarLabelStyle: {
          fontFamily: 'NunitoSans_600SemiBold',
          fontSize: 12,
        },
        headerStyle: { backgroundColor: palette.mist },
        headerTitleStyle: {
          fontFamily: 'Fraunces_600SemiBold',
          color: palette.ink,
        },
        headerShadowVisible: false,
        headerShown: useClientOnlyValue(false, true),
      }}>
      <Tabs.Screen
        name="here"
        options={{
          title: 'Here',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: 'mappin.and.ellipse', android: 'place', web: 'place' }}
              tintColor={color}
              size={26}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="connections"
        options={{
          title: 'Connections',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: 'person.2', android: 'group', web: 'group' }}
              tintColor={color}
              size={26}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: 'Me',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: 'person.crop.circle', android: 'person', web: 'person' }}
              tintColor={color}
              size={26}
            />
          ),
        }}
      />
    </Tabs>
  );
}
