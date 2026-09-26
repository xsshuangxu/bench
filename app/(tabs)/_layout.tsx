import { SymbolView } from 'expo-symbols';
import { Tabs } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';

import { fonts, palette } from '@/constants/Theme';

function TabGlyph({
  focused,
  color,
  ios,
  iosOn,
  fallback,
}: {
  focused: boolean;
  color: string;
  ios: 'mappin.and.ellipse' | 'person.2' | 'person.crop.circle';
  iosOn: 'mappin.circle.fill' | 'person.2.fill' | 'person.crop.circle.fill';
  fallback: 'place' | 'group' | 'person';
}) {
  return (
    <View style={[styles.glyph, focused && styles.glyphOn]}>
      <SymbolView
        name={{
          ios: focused ? iosOn : ios,
          android: fallback,
          web: fallback,
        }}
        tintColor={color}
        size={focused ? 26 : 24}
        weight={focused ? 'semibold' : 'regular'}
      />
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.leafDeep,
        tabBarInactiveTintColor: palette.inkMuted,
        tabBarStyle: {
          backgroundColor: palette.white,
          borderTopColor: palette.border,
          height: Platform.OS === 'web' ? 64 : Platform.OS === 'ios' ? 88 : 64,
          paddingTop: 8,
          paddingBottom: Platform.OS === 'web' ? 8 : undefined,
        },
        sceneStyle: {
          backgroundColor: palette.cream,
        },
        tabBarLabelStyle: {
          fontFamily: fonts.bodySemi,
          fontSize: 12,
        },
        tabBarItemStyle: {
          paddingTop: 2,
        },
      }}>
      <Tabs.Screen
        name="here"
        options={{
          title: 'Here',
          tabBarIcon: ({ color, focused }) => (
            <TabGlyph
              focused={focused}
              color={focused ? palette.white : String(color)}
              ios="mappin.and.ellipse"
              iosOn="mappin.circle.fill"
              fallback="place"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="connections"
        options={{
          title: 'Connections',
          tabBarIcon: ({ color, focused }) => (
            <TabGlyph
              focused={focused}
              color={focused ? palette.white : String(color)}
              ios="person.2"
              iosOn="person.2.fill"
              fallback="group"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: 'Me',
          tabBarIcon: ({ color, focused }) => (
            <TabGlyph
              focused={focused}
              color={focused ? palette.white : String(color)}
              ios="person.crop.circle"
              iosOn="person.crop.circle.fill"
              fallback="person"
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  glyph: {
    width: 44,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyphOn: {
    backgroundColor: palette.leaf,
  },
});
