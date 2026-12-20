import { useEffect, useRef } from 'react';

/** Runs the callback after a dropped connection is back, to load what was missed. */
export function useRealtimeReconnect(callback: () => void): void {
    const callbackRef = useRef(callback);
    callbackRef.current = callback;

    useEffect(() => {
        const connection = window.Echo?.connector.pusher.connection;

        if (!connection) {
            return;
        }

        let wasConnected = connection.state === 'connected';

        const handleConnected = () => {
            if (wasConnected) {
                callbackRef.current();
            }

            wasConnected = true;
        };

        connection.bind('connected', handleConnected);

        return () => {
            connection.unbind('connected', handleConnected);
        };
    }, []);
}
