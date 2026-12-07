// hooks/useFormValidation.ts

type FieldConfig = {
    value: string;
    rules: ((val: string) => string | null)[];
    initialValue?: string;
};

type FormConfig = {
    [key: string]: FieldConfig;
};

export const useFormValidation = (formConfig: FormConfig) => {
    const errors: { [key: string]: string | null } = {};
    let allValid = true;
    let tracksChanges = false;
    let hasChanges = false;

    for (const key in formConfig) {
        const { value, rules, initialValue } = formConfig[key];
        const safeValue = value ?? '';
        let error: string | null = null;

        if (initialValue !== undefined) {
            tracksChanges = true;
            if (safeValue !== initialValue) {
                hasChanges = true;
            }
        }

        for (const rule of rules) {
            error = rule(safeValue);
            if (error) break;
        }

        errors[key] = error;
        if (error) {
            allValid = false;
        }
    }

    const activeButton = tracksChanges ? (hasChanges && allValid) : allValid;

    return { errors, activeButton };
};
