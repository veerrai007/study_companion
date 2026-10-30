'use client'
import { createContext, useState, useContext, Dispatch, SetStateAction } from 'react';
import { Results } from '@/types/ApiResponse';

export interface QuizContextType {
    resultt?: Results;
    setResult: Dispatch<SetStateAction<Results | undefined>>;
}

export const QuizContext = createContext<QuizContextType>({
    resultt: undefined,
    setResult: () => {},
});

export const useQuizContext = () => useContext(QuizContext);

export const QuizState = ({ children }: { children: React.ReactNode }) => {
    const [resultt, setResult] = useState<Results>();

    return (
        <QuizContext.Provider value={{ resultt, setResult }}>
            {children}
        </QuizContext.Provider>
    );
};
