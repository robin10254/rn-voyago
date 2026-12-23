import { useNetInfo } from '@react-native-community/netinfo';

/** true / false, or null while NetInfo is still checking. */
export function useOnlineStatus(): boolean | null {
  const { isConnected, isInternetReachable } = useNetInfo();
  if (isConnected === null) return null;
  return isConnected && isInternetReachable !== false;
}
