export const extractErrorMessage = (error: unknown, fallback: string): string => {
  if (!error) {
    return fallback;
  }

  if (typeof error === 'string') {
    return error || fallback;
  }

  if (error instanceof Error) {
    return error.message || fallback;
  }

  if (typeof error === 'object') {
    const candidate = error as {
      message?: string;
      msg?: string;
      error_description?: string;
      response?: {
        data?: {
          message?: string;
          msg?: string;
          error_description?: string;
        };
      };
    };

    return (
      candidate.message ||
      candidate.msg ||
      candidate.error_description ||
      candidate.response?.data?.message ||
      candidate.response?.data?.msg ||
      candidate.response?.data?.error_description ||
      fallback
    );
  }

  return fallback;
};
