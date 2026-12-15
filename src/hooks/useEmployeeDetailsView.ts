import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useEmployeeOnboarding } from './useEmployeeOnboarding.ts';
import { useEmployeeDetails } from './useEmployeeDetails.ts';

export function useEmployeeDetailsView() {
  const navigate = useNavigate();
  const employeeDetails = useEmployeeDetails();
  const onboarding = useEmployeeOnboarding(employeeDetails.currentEmploye, employeeDetails.reloadEmployes);
  const navigateBack = useCallback((): void => {
    navigate('/operations/employes');
  }, [navigate]);

  return {
    ...employeeDetails,
    onboarding,
    navigateBack,
  };
}

export type EmployeeDetailsViewModel = ReturnType<typeof useEmployeeDetailsView>;
