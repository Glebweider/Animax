import React, { createContext, useState, ReactNode, useContext, useCallback, useMemo } from 'react';
import Alert from './Alert';


interface AlertContextProps {
    showAlert: (message: string) => void;
    hideAlert: () => void;
}

const AlertContext = createContext<AlertContextProps | undefined>(undefined);

export const useAlert = (): AlertContextProps => {
    const context = useContext(AlertContext);
    if (!context) {
        throw new Error('useAlert must be used within an AlertProvider');
    }
    return context;
};

export const AlertProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [alertMessage, setAlertMessage] = useState<string | null>(null);

    const showAlert = useCallback((message: string) => {
        setAlertMessage(message);
    }, []);

    const hideAlert = useCallback(() => {
        setAlertMessage(null);
    }, []);

    const value = useMemo(() => ({ showAlert, hideAlert }), [showAlert, hideAlert]);

    return (
        <AlertContext.Provider value={value}>
            {children}
            {alertMessage && <Alert message={alertMessage} onClose={hideAlert} />}
        </AlertContext.Provider>
    );
};
