// src/components/ThemeToggle.js
import React from 'react';
import { View, Switch, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle() {
  const { theme, isDarkMode, toggleTheme } = useTheme();
  
  return (
    <TouchableOpacity 
      style={[styles.container, { backgroundColor: theme.colors.surface }]}
      onPress={toggleTheme}
    >
      <Ionicons 
        name={isDarkMode ? "moon" : "sunny"} 
        size={22} 
        color={theme.colors.text} 
      />
      <Switch
        value={isDarkMode}
        onValueChange={toggleTheme}
        trackColor={{ false: '#D1D5DB', true: '#3B82F6' }}
        style={{ marginLeft: 10 }}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginHorizontal: 20,
    marginVertical: 10,
  },
});