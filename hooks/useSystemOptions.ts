import { useState, useEffect } from 'react';
import { db } from '../services/database';
import { socket } from '../services/socket';
import { SystemOptions } from '../services/database';

export const useSystemOptions = () => {
    const [systemOptions, setSystemOptions] = useState<SystemOptions | null>(null);

    useEffect(() => {
        let mounted = true;
        
        const fetchOptions = async () => {
            const opts = await db.getSystemOptions();
            if (mounted) setSystemOptions(opts);
        };
        fetchOptions();

        const handleSocket = (opts: SystemOptions) => {
            if (opts) setSystemOptions(opts);
        };
        const handleWindowEvent = (e: Event) => {
            const detail = (e as CustomEvent)?.detail;
            if (detail) setSystemOptions(detail);
        };

        socket.on('admin:system_options_updated', handleSocket);
        window.addEventListener('system_options_updated', handleWindowEvent);

        return () => {
            mounted = false;
            socket.off('admin:system_options_updated', handleSocket);
            window.removeEventListener('system_options_updated', handleWindowEvent);
        };
    }, []);

    return systemOptions;
};
