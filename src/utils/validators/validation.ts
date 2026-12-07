// utils/validation.ts

export const isEmail = (email: string): boolean => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email.trim());
};

export const isPhoneNumber = (phone: string): boolean => {
    const re = /^\+?[0-9]{7,15}$/;
    return re.test(phone.trim());
};
