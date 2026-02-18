import { QueryClient } from '@tanstack/react-query';

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            retry: 2,
            staleTime: 1000 * 60 * 15, // 15 minutes
            gcTime: 1000 * 60 * 60, // 60 minutes
            refetchOnWindowFocus: false,
        },
    },
});

export default queryClient;
