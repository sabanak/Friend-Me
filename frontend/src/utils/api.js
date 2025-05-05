export const formatApiError = (error) => {
    return error.response?.data?.message || error.message || 'An unexpected error occurred';
};

export const getAuthConfig = () => {
    const token = localStorage.getItem('accessToken');
    return {
        headers: { Authorization: `Bearer ${token}` }
    };
};
