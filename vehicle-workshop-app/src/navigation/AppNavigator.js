import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SplashScreen from '../screens/SplashScreen';
import Onboarding from '../screens/Onboarding';
import Login from '../screens/Login';
import Signup from '../screens/Signup';
import Verify from '../screens/Verify';
import { CustomerProvider } from '../context/CustomerContext';
import EditProfile from '../screens/Customer/EditProfile';
import CustomerChat from '../screens/Customer/CustomerChat';
import CustomerDashboard from '../screens/Customer/CustomerDashboard';
import AddVehicle from '../screens/Customer/AddVehicle';
import PostIssue from '../screens/Customer/PostIssue';
import WorkshopList from '../screens/Customer/WorkshopList';
import RequestDetails from '../screens/Customer/RequestDetails';
import Help from '../screens/Customer/Help';
import ContactSupport from '../screens/Customer/ContactSupport';
import FAQ from '../screens/Customer/FAQ';
import HelpComplaints from '../screens/Common/HelpComplaints';
import MechanicDashboard from '../screens/Mechanic/MechanicDashboard';
import MechanicBid from '../screens/Mechanic/MechanicBid';
import MechanicEditProfile from '../screens/Mechanic/MechanicEditProfile';
import MechanicHelp from '../screens/Mechanic/MechanicHelp';
import AdminDashboard from '../screens/Admin/AdminDashboard';
import ManageCustomers from '../screens/Admin/ManageCustomers';
import ManageWorkshops from '../screens/Admin/ManageWorkshops';
import ComplaintsInbox from '../screens/Admin/ComplaintsInbox';
import RatingsReviews from '../screens/Admin/RatingsReviews';
import AdminSettings from '../screens/Admin/AdminSettings';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <CustomerProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="SplashScreen" component={SplashScreen} />
        <Stack.Screen name="Onboarding" component={Onboarding} />
        <Stack.Screen name="Login" component={Login} />
        <Stack.Screen name="Signup" component={Signup} />
        <Stack.Screen name="Verify" component={Verify} />
        <Stack.Screen name="CustomerDashboard" component={CustomerDashboard} />
        <Stack.Screen name="AddVehicle" component={AddVehicle} />
        <Stack.Screen name="PostIssue" component={PostIssue} />
        <Stack.Screen name="WorkshopList" component={WorkshopList} />
        <Stack.Screen name="RequestDetails" component={RequestDetails} />
        <Stack.Screen name="EditProfile" component={EditProfile} />
        <Stack.Screen name="CustomerChat" component={CustomerChat} />
        <Stack.Screen name="Help" component={Help} />
        <Stack.Screen name="HelpComplaints" component={HelpComplaints} />
        <Stack.Screen name="ContactSupport" component={ContactSupport} />
        <Stack.Screen name="FAQ" component={FAQ} />

        {/* Mechanic screens */}
        <Stack.Screen name="MechanicDashboard" component={MechanicDashboard} />
        <Stack.Screen name="MechanicBid" component={MechanicBid} />
        <Stack.Screen name="MechanicEditProfile" component={MechanicEditProfile} />
        <Stack.Screen name="MechanicHelp" component={MechanicHelp} />

        {/* Admin screens */}
        <Stack.Screen name="AdminDashboard" component={AdminDashboard} />
        <Stack.Screen name="ManageCustomers" component={ManageCustomers} />
        <Stack.Screen name="ManageWorkshops" component={ManageWorkshops} />
        <Stack.Screen name="ComplaintsInbox" component={ComplaintsInbox} />
        <Stack.Screen name="RatingsReviews" component={RatingsReviews} />
        <Stack.Screen name="AdminSettings" component={AdminSettings} />
      </Stack.Navigator>
      </NavigationContainer>
    </CustomerProvider>
  );
}
