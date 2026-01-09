import {
  reactExtension,
  Banner,
  InlineLayout,
  Text,
  Image,
  useSettings,
  useStorage,
} from "@shopify/ui-extensions-react/checkout";
import { useState, useEffect } from "react";

export default reactExtension("purchase.checkout.block.render", () => (
  <Extension />
));

function Extension() {
  const settings = useSettings();
  const storage = useStorage();

  // Get settings with defaults
  const timerDuration = parseInt(settings.timer_duration) || 10;
  const activeTitle = settings.active_title || "Order reserved for the next";
  const activeSubtitle = settings.active_subtitle || "minutes. Complete checkout now to secure your deal.";
  const expiredTitle = settings.expired_title || "Time has expired";
  const showIcon = settings.show_icon !== false; // default true
  const borderStyle = settings.border_style || "base";
  const cornerRadius = settings.corner_radius || "base";

  // Storage key for this timer
  const STORAGE_KEY = "checkout_timer_data";

  // Initialize timer with storage persistence
  const [timeLeft, setTimeLeft] = useState(timerDuration * 60);
  const [isExpired, setIsExpired] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize from storage on mount - ONLY RUNS ONCE
  useEffect(() => {
    const initTimer = async () => {
      try {
        const stored = await storage.read(STORAGE_KEY);
        if (stored) {
          const { endTime } = JSON.parse(stored);
          const remaining = Math.max(0, Math.floor((endTime - Date.now()) / 1000));

          // If timer has expired, start a new one on reload
          if (remaining <= 0) {
            const newEndTime = Date.now() + timerDuration * 60 * 1000;
            await storage.write(
              STORAGE_KEY,
              JSON.stringify({ endTime: newEndTime })
            );
            setTimeLeft(timerDuration * 60);
            setIsExpired(false);
          } else {
            // Timer still running, continue from where it left off
            setTimeLeft(remaining);
            setIsExpired(false);
          }
        } else {
          // No stored timer, create new one
          const endTime = Date.now() + timerDuration * 60 * 1000;
          await storage.write(
            STORAGE_KEY,
            JSON.stringify({ endTime })
          );
          setTimeLeft(timerDuration * 60);
          setIsExpired(false);
        }
      } catch (error) {
        // If storage fails, just use memory-based timer
        console.error("Storage error:", error);
        setTimeLeft(timerDuration * 60);
        setIsExpired(false);
      } finally {
        setIsInitialized(true);
      }
    };

    initTimer();
  }, []); // Empty dependency array - runs only once on mount

  // Countdown interval
  useEffect(() => {
    if (!isInitialized) return;

    if (timeLeft <= 0) {
      setIsExpired(true);
      return;
    }

    const interval = setInterval(async () => {
      try {
        const stored = await storage.read(STORAGE_KEY);
        if (stored) {
          const { endTime } = JSON.parse(stored);
          const remaining = Math.max(0, Math.floor((endTime - Date.now()) / 1000));

          setTimeLeft(remaining);

          if (remaining <= 0) {
            setIsExpired(true);
          }
        }
      } catch (error) {
        // Fallback to simple countdown if storage fails
        setTimeLeft((prevTime) => {
          if (prevTime <= 1) {
            setIsExpired(true);
            return 0;
          }
          return prevTime - 1;
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft, isInitialized]);

  // Format time as MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Base64 encoded SVG icons
  // Active icon - outlined checkmark in circle
  const activeIconBase64 = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNiAxNiIgd2lkdGg9IjIyIiBoZWlnaHQ9IjIyIj48ZyBjbGlwLXBhdGg9InVybCgjY2hlY2tDaXJjbGVfc3ZnX19hKSI+PGNpcmNsZSBjeD0iOCIgY3k9IjgiIHI9IjYuNSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjNGQ3YTUwIiBzdHJva2Utd2lkdGg9IjEuNSI+PC9jaXJjbGU+PHBhdGggc3Ryb2tlPSIjNGQ3YTUwIiBzdHJva2Utd2lkdGg9IjEuNSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBkPSJtNS41IDguMTcgMS41NjUgMS41MjhjLjEwOC4xMDUuMTYyLjE1Ny4yMjIuMTc1YS4yNS4yNSAwIDAgMCAuMTYyLS4wMDljLjA1OS0uMDIzLjEwNy0uMDgxLjIwMy0uMTk2TDEwLjUgNi4yNSIgZmlsbD0ibm9uZSI+PC9wYXRoPjwvZz48ZGVmcz48Y2xpcFBhdGggaWQ9ImNoZWNrQ2lyY2xlX3N2Z19fYSI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTAgMGgxNnYxNkgweiI+PC9wYXRoPjwvY2xpcFBhdGg+PC9kZWZzPjwvc3ZnPg==";

  // Expired icon - warning triangle
  const expiredIconBase64 = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNCAxNCIgd2lkdGg9IjIwIiBoZWlnaHQ9IjIwIj48cGF0aCBzdHJva2U9IiM4ZjY5MDAiIHN0cm9rZS13aWR0aD0iMS41IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBkPSJNNi45OSA5Ljk5aC4wMnYuMDJoLS4wMnoiPjwvcGF0aD48cGF0aCBzdHJva2U9IiM4ZjY5MDAiIHN0cm9rZS13aWR0aD0iMS41IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGQ9Ik03IDQuNzVWNy41Ij48L3BhdGg+PHBhdGggc3Ryb2tlPSIjOGY2OTAwIiBzdHJva2Utd2lkdGg9IjEuNSIgZmlsbD0ibm9uZSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgZD0iTTUuNiAyLjcxOGMtLjE3Ni4zNTctLjk4OCAxLjkwNi0xLjgxIDMuNDc1bC0uMDEzLjAyNWEzNzEgMzcxIDAgMCAwLTEuODEzIDMuNDhjLS4yNjcuNTM5LS4zMiAxLjIwMS4wNDYgMS43NTZzMS4wMTQuNzk2IDEuNzE3Ljc5Nmg2LjU0NmMuNzAzIDAgMS4zNTEtLjI0MiAxLjcxNy0uNzk2LjM2NS0uNTU1LjMxMy0xLjIxNy4wNDYtLjc1Ni0uMTg2LS4zNzUtMS0xLjkzLTEuODEtMy40NzNsLS4wMTYtLjAzMkEzODIgMzgyIDAgMCAxIDguNCAyLjcxOGMtLjI2Ni0uNTM1LS43NTYtLjk2OC0xLjQtLjk2OHMtMS4xMzQuNDMzLTEuNC45NjgiPjwvcGF0aD48L3N2Zz4=";

  // Don't render until initialized
  if (!isInitialized) {
    return null;
  }

  return (
    <Banner
      status={isExpired ? "critical" : "critical"}
      border={borderStyle}
      cornerRadius={cornerRadius}
    >
      <Text size="base" emphasis="bold">
        {isExpired ? (
          expiredTitle
        ) : (
          <>
            {activeTitle}{" "}
            <Text emphasis="bold">{formatTime(timeLeft)}</Text>
            {" "}{activeSubtitle}
          </>
        )}
      </Text>
    </Banner>
  );
}