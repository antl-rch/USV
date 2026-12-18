import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useEmployeeOnboarding } from './useEmployeeOnboarding.ts';
import { useEmployeeDetails } from './useEmployeeDetails.ts';

const reactivationDateFormat = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Europe/Paris',
});

export function useEmployeeDetailsView() {
  const navigate = useNavigate();
  const employeeDetails = useEmployeeDetails();
  const onboarding = useEmployeeOnboarding(employeeDetails.currentEmploye, employeeDetails.reloadEmployes);
  const reactivations = (employeeDetails.currentEmploye?.reactivations_at ?? [])
    .map((timestamp) => ({ timestamp, label: reactivationDateFormat.format(new Date(timestamp)) }))
    .reverse();
  const navigateBack = useCallback((): void => {
    navigate('/operations/employes');
  }, [navigate]);

  return {
    ...employeeDetails,
    onboarding,
    reactivations,
    navigateBack,
  };
}

export type EmployeeDetailsViewModel = ReturnType<typeof useEmployeeDetailsView>;
