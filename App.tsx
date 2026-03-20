// Importing react-native-reanimated early (common in real apps via
// navigation, intercom, observables, etc.) triggers the circular dependency.
import "react-native-reanimated"

import { StatusBar } from "expo-status-bar"
import { Text, View } from "react-native"

export default function App() {
	return (
		<View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
			<Text>If you see this, the bug is fixed!</Text>
			<StatusBar style="auto" />
		</View>
	)
}
