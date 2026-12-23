import { Redirect, useLocalSearchParams } from 'expo-router';

/**
 * Deep link: voyago://pay?to=01XXXXXXXXX (the content of a Voyago QR).
 * Opening it from the camera app / a message lands here -> Send money.
 */
export default function PayLink() {
  const { to } = useLocalSearchParams<{ to?: string }>();
  return <Redirect href={{ pathname: '/send-money', params: to ? { to } : {} }} />;
}
