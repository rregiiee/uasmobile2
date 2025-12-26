import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import LandingScreen from "../screens/LandingScreen";
import LoginScreen from "../screens/LoginScreen";
import RegisterScreen from "../screens/RegisterScreen";
import DashboardScreen from "../screens/DashboardScreen";

import KHSScreen from "../screens/KHSScreen";
import AddKHSForm from "../screens/AddKHSForm";
import EditKHSScreen from "../screens/EditKHSScreen";
import EditProfile from "../screens/EditProfile";
import MenuTugas from "../screens/MenuTugas";

import PembayaranScreen from "../screens/PembayaranScreen";
import ProfileScreen from "../screens/ProfileScreen";
import ListPesanScreen from "../screens/ListPesanScreen";
import BuatPesanScreen from "../screens/BuatPesanScreen";
import EditPesanScreen from "../screens/EditPesanScreen";
import DetailPesanScreen from "../screens/DetailPesanScreen";
import JadwalScreen from "../screens/JadwalScreen";
import SettingNotifikasiScreen from "../screens/SettingNotifikasiScreen";
import NotifikasiDetailScreen from "../screens/NotifikasiDetailScreen";

import DetailTugas from "../screens/DetailTugas";
const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Landing" component={LandingScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="Dashboard" component={DashboardScreen} />
 
        <Stack.Screen name="Profile" component={ProfileScreen} />
<Stack.Screen name="JadwalScreen" component={JadwalScreen} />
<Stack.Screen name="SettingNotifikasi" component={SettingNotifikasiScreen} />
<Stack.Screen name="NotifikasiDetail" component={NotifikasiDetailScreen} />
        <Stack.Screen name="KHSScreen" component={KHSScreen} />
        <Stack.Screen name="AddKHSForm" component={AddKHSForm} />
        <Stack.Screen name="EditKHSScreen" component={EditKHSScreen} />
        <Stack.Screen name="EditProfile" component={EditProfile} />
        <Stack.Screen name="MenuTugas" component={MenuTugas} />
             <Stack.Screen name="DetailTugas" component={DetailTugas} />
             
<Stack.Screen name="ListPesan" component={ListPesanScreen} />
<Stack.Screen name="BuatPesan" component={BuatPesanScreen} />
<Stack.Screen name="EditPesan" component={EditPesanScreen} />
<Stack.Screen name="DetailPesan" component={DetailPesanScreen} />
     
        <Stack.Screen name="PembayaranScreen" component={PembayaranScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
