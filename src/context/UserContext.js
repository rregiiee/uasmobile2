// src/context/UserContext.js
import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [userData, setUserData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load user data from AsyncStorage on app start
const loadUserData = async () => {
  try {
    setIsLoading(true);
    
    // 1. CEK AKUN AKTIF
    const currentUserNIM = await AsyncStorage.getItem('currentActiveUser');
    console.log("🔍 Active User:", currentUserNIM);
    
    if (!currentUserNIM) {
      setUserData(null);
      return;
    }
    
    // 2. LOAD DENGAN KEY YANG BENAR
    const userKey = `userData_${currentUserNIM}`;
    const data = await AsyncStorage.getItem(userKey);
    
    if (data) {
      setUserData(JSON.parse(data));
    } else {
      setUserData(null);
    }
    
  } catch (error) {
    console.error("Error loading user data:", error);
  } finally {
    setIsLoading(false);
  }
};

const updateUserData = async (newData) => {
  try {
    if (!newData?.nim) return false;
    
    // SIMPAN DENGAN KEY YANG BENAR
    const userKey = `userData_${newData.nim}`;
    await AsyncStorage.setItem(userKey, JSON.stringify(newData));
    await AsyncStorage.setItem('currentActiveUser', newData.nim);
    
    setUserData(newData);
    return true;
    
  } catch (error) {
    console.error("Error updating user data:", error);
    return false;
  }
};
  // Clear user data (for logout)
  const clearUserData = async () => {
    try {
      await AsyncStorage.removeItem("userData");
      setUserData(null);
      return true;
    } catch (error) {
      console.error("Error clearing user data:", error);
      return false;
    }
  };

  // Load data on mount
  useEffect(() => {
    loadUserData();
  }, []);

  return (
    <UserContext.Provider value={{
      userData,
      isLoading,
      updateUserData,
      clearUserData,
      refreshUserData: loadUserData
    }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};