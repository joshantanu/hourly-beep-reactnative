//
// You are seeing the "Could not resolve" error. This is a common
// issue where the React Native bundler (Metro) is not finding the
// installed packages. The code in this file is correct.
//
// Please follow these TERMINAL commands EXACTLY to fix this:
//
// 1. In Terminal 1 (where `npx ... start` is running), press CTRL + C to stop it.
//
// 2. In Terminal 2 (where `npx ... run-android` ran), press CTRL + C (if it's running).
//
// 3. Run this command to install the missing package (if you haven't):
//    npm install @notifee/react-native
//
// 4. Run this command in Terminal 1 to clear the bundler's cache:
//    npx @react-native-community/cli start --reset-cache
//
// 5. In a NEW Terminal 2, re-build and re-install the app (this is critical):
//    npx react-native run-android
//
// This will force a full rebuild and sync everything.
//

import React, {useEffect} from 'react';
import {
  SafeAreaView,
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Alert,
  Platform, // Import Platform here
} from 'react-native';
import notifee, {
  TimestampTrigger,
  TriggerType,
  RepeatFrequency,
  AndroidImportance, // FIX: Import AndroidImportance
  AuthorizationStatus, // FIX: Import AuthorizationStatus
} from '@notifee/react-native';

// A unique ID for our repeating notification
const CHANNEL_ID = 'hourly-beep-channel';

// --- NEW: IDs for our three triggers ---
const HALF_HOUR_BEEP_ID = 'half-hour-beep';
const HOURLY_BEEP_ID_1 = 'hourly-beep-1';
const HOURLY_BEEP_ID_2 = 'hourly-beep-2';
// --- End NEW ---

function App() { // Removed explicit React.JSX.Element return type
  useEffect(() => {
    // We must request permission on Android 13+ to post notifications
    // We can do this as soon as the app loads
    requestNotificationPermission();

    // It's also good practice to create the channel as soon as the app starts
    // This function is "idempotent", meaning it's safe to call multiple times.
    createNotificationChannel();
  }, []);

  /**
   * On Android 13+ (API 33), we must request POST_NOTIFICATIONS permission.
   */
  const requestNotificationPermission = async () => {
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      try {
        const permissions = await notifee.requestPermission();
        // FIX: Use `AuthorizationStatus.DENIED` directly
        if (permissions.android.alert === AuthorizationStatus.DENIED) {
          Alert.alert(
            'Permission Denied',
            'To receive hourly beeps, you must grant notification permission.',
          );
        }
      } catch (error) {
        console.error('Error requesting permission:', error);
      }
    }
  };

  /**
   * Creates the notification channel required for Android.
   * This lets the user control the sound and priority.
   */
  const createNotificationChannel = async () => {
    try {
      await notifee.createChannel({
        id: CHANNEL_ID,
        name: 'Hourly Beeps',
        // --- MODIFIED: Use HIGH importance and disable channel sound ---
        importance: AndroidImportance.HIGH,
        bypassDnd: true, // Allow it to make sound even in Do Not Disturb
        sound: null, // This is critical to allow per-notification sounds
        // --- End MODIFIED ---
      });
      console.log('Notification channel created');
    } catch (error) {
      console.error('Error creating channel:', error);
    }
  };

  /**
   * Schedules repeating notifications for half-hour and hourly beeps.
   */
  const startHourlyBeep = async () => {
    try {
      // --- NEW LOGIC ---
      const now = new Date();

      // 1. Calculate next half-hour time
      const triggerTimeHalfHour = new Date(now);
      if (now.getMinutes() < 30) {
        // Current time is :00 to :29, set for :30 of this hour
        triggerTimeHalfHour.setMinutes(30, 0, 0);
      } else {
        // Current time is :30 to :59, set for :30 of the *next* hour
        triggerTimeHalfHour.setHours(now.getHours() + 1, 30, 0, 0);
      }

      // 2. Calculate next hour time
      const triggerTimeHour = new Date(now);
      triggerTimeHour.setHours(now.getHours() + 1, 0, 0, 0);

      // 3. Create Half-Hour Trigger (1 beep)
      const triggerHalfHour: TimestampTrigger = {
        type: TriggerType.TIMESTAMP,
        timestamp: triggerTimeHalfHour.getTime(),
        repeatFrequency: RepeatFrequency.HOURLY, // Will repeat at :30 every hour
      };
      await notifee.createTriggerNotification(
        {
          id: HALF_HOUR_BEEP_ID,
          title: 'Half-Hour Beep',
          body: 'Your half-hour reminder!',
           android: {
            channelId: CHANNEL_ID,
            importance: AndroidImportance.HIGH,
            sound: 'casio_beep1',
            autoCancel: true,
            timeoutAfter: 1000,
            pressAction: {
              id: 'default',
            },
          },
        },
        triggerHalfHour,
      );

      // 4. Create Hourly Trigger (Beep 1)
      const triggerHour1: TimestampTrigger = {
        type: TriggerType.TIMESTAMP,
        timestamp: triggerTimeHour.getTime(),
        repeatFrequency: RepeatFrequency.HOURLY, // Will repeat at :00 every hour
      };
      await notifee.createTriggerNotification(
        {
          id: HOURLY_BEEP_ID_1,
          title: 'Hourly Beep',
          body: 'Your hourly reminder! (1/2)',
           android: {
            channelId: CHANNEL_ID,
            importance: AndroidImportance.HIGH,
            sound: 'casio_beep2',
            autoCancel: true,
            timeoutAfter: 1000,
            pressAction: {
              id: 'default',
            },
          },
        },
        triggerHour1,
      );

      // 5. Create Hourly Trigger (Beep 2, 2 seconds later)
      const triggerHour2: TimestampTrigger = {
        type: TriggerType.TIMESTAMP,
        timestamp: triggerTimeHour.getTime() + 2000, // 2 seconds after the hour
        repeatFrequency: RepeatFrequency.HOURLY, // Will repeat at :00:02 every hour
      };
      await notifee.createTriggerNotification(
        {
          id: HOURLY_BEEP_ID_2,
          title: 'Hourly Beep',
          body: 'Your hourly reminder! (2/2)',
           android: {
            channelId: CHANNEL_ID,
            importance: AndroidImportance.HIGH,
            sound: 'casio_beep2',
            autoCancel: true,
            timeoutAfter: 1000,
            pressAction: {
              id: 'default',
            },
          },
        },
        triggerHour2,
      );
      // --- END NEW LOGIC ---

      console.log('All beeps scheduled!');
      Alert.alert(
        'Success!',
        `Hourly (double) and half-hourly (single) beeps have been scheduled.`,
      );

      // Play a sound to confirm the beeps are set
      await notifee.displayNotification({
        id: 'confirmation-beep',
        title: 'Hourly Beep Started',
        body: 'Confirmation beep.',
        android: {
          channelId: CHANNEL_ID,
          importance: AndroidImportance.HIGH,
          sound: 'casio_beep1',
          autoCancel: true,
          timeoutAfter: 1000,
          pressAction: {
            id: 'default',
          },
        },
      });
    } catch (error) {
      console.error('Error scheduling notification:', error);
      Alert.alert('Error', 'Could not schedule the hourly beep.');
    }
  };

  /**
   * Cancels the repeating notification.
   */
  const stopHourlyBeep = async () => {
    try {
      // --- MODIFIED: Cancel all three triggers ---
      await notifee.cancelNotification(HALF_HOUR_BEEP_ID);
      await notifee.cancelNotification(HOURLY_BEEP_ID_1);
      await notifee.cancelNotification(HOURLY_BEEP_ID_2);
      // --- End MODIFIED ---

      console.log('All beeps cancelled.');
      Alert.alert('Stopped', 'All hourly and half-hourly beeps have been cancelled.');
    } catch (error) {
      console.error('Error cancelling notification:', error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Hourly Beep App</Text>
        <Text style={styles.description}>
          Press "Start" to schedule a beep at the top of every hour.
        </Text>

        <TouchableOpacity style={styles.button} onPress={startHourlyBeep}>
          <Text style={styles.buttonText}>Start Hourly Beep</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.stopButton]}
          onPress={stopHourlyBeep}>
          <Text style={styles.buttonText}>Stop Hourly Beep</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f4f8',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1a202c',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: '#4a5568',
    textAlign: 'center',
    marginBottom: 30,
  },
  button: {
    backgroundColor: '#48bb78',
    paddingVertical: 15,
    paddingHorizontal: 40,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
    marginBottom: 20,
  },
  stopButton: {
    backgroundColor: '#f56565',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default App;
