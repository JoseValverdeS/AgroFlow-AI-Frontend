import { useEffect, useState } from 'react';

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    // Implementacion real pendiente: usar @react-native-community/netinfo.
    setOnline(true);
  }, []);

  return online;
}
