import { Stack } from "expo-router";
import { TodoProvider } from "./contexts/TodoContext"; // Import TodoProvider

export default function RootLayout() {
  return (
    <TodoProvider> {/* Tambahkan wrapper ini */}
      <Stack>
        <Stack.Screen 
          name="index" 
          options={{ 
            title: "Todo App", 
            headerShown: false 
          }} 
        />
      </Stack>
    </TodoProvider>
  );
}