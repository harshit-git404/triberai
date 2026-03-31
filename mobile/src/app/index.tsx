import { useEffect } from 'react';

import { getHealth } from '../services/api/health';

export default function IndexRoute() {
  useEffect(() => {
    void getHealth()
      .then((response) => {
        console.log('API connected');
        console.log(response);
      })
      .catch((error) => {
        console.error('API connection failed', error);
      });
  }, []);

  return null;
}
