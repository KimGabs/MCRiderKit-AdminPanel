import React, { useEffect, useState } from "react";
import { ref, onValue } from "firebase/database";
import { rtdb } from "../firebase"; // Import the initialized RTDB instance

export const FirebaseTestComponent: React.FC = () => {
  const [welcomeMessage, setWelcomeMessage] = useState<string>("Loading db status...");
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const usersRef = ref(rtdb, "users"); // Remove the specific user ID

  onValue(usersRef, (snapshot) => {
  if (snapshot.exists()) {
    const usersData = snapshot.val();
    
    // Convert object to array for easier handling
    const usersList = Object.keys(usersData).map(userId => ({
      id: userId,
      ...usersData[userId]
    }));
    
    console.log("All users:", usersList);
    // Result: [{ id: "4AStb3UUt3aPCWQqxGql7SoiZND2", email: "jordan@gg.com", ... }, ...]
  }
});


  useEffect(() => {
    // 1. Point to a path in your database (e.g., "settings/welcome_message")
    const testRef = ref(rtdb, "settings/welcome_message");

    // 2. Start a listener to read data in real-time
    const unsubscribe = onValue(
      testRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setWelcomeMessage(snapshot.val()); // Update the UI state with real data
        } else {
          setWelcomeMessage("Database path empty! But connection succeeded.");
        }
        setIsConnected(true);
      },
      (error) => {
        console.error("Firebase read failed:", error);
        setWelcomeMessage(`Error: ${error.message}`);
        setIsConnected(false);
      }
    );

    // 3. Cleanup connection when component is closed
    return () => unsubscribe();
  }, []);

  return (
    <div className="p-6 bg-[#111114] border border-[#27272a] rounded-xl text-center space-y-3">
      <h3 className="font-semibold text-white">Firebase Connection Test</h3>
      <p className="text-sm text-zinc-300">
        Message retrieved: <strong className="text-indigo-400">{welcomeMessage}</strong>
      </p>
      
      {/* Light status indicator */}
      <div className="flex items-center justify-center gap-2 text-xs">
        <span className={`h-2.5 w-2.5 rounded-full ${isConnected ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`} />
        <span className="text-zinc-400">
          {isConnected ? "Linked to Firebase Database" : "Offline / Restricted Access"}
        </span>
      </div>
    </div>
  );
};