import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
    const [theme, setTheme] = useState(() => {
        // Interrogate cache bypassing standard behaviors guaranteeing persistence
        const savedTheme = localStorage.getItem('settlr_theme');
        if (savedTheme) {
            return savedTheme;
        }
        return 'light';
    });

    useEffect(() => {
        // Enforce structural parameters directly onto the HTML canvas parsing `dark:` Tailwind overrides natively.
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
        // Permanently bind config to cache preventing navigation resets
        localStorage.setItem('settlr_theme', theme);
    }, [theme]);

    const toggleTheme = () => {
        setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
    };

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    return useContext(ThemeContext);
}
