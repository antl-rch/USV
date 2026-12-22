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
  const employee = employeeDetails.currentEmploye;
  const personalInformation = employee ? [
    { label: 'Prénom', value: employee.prenom },
    { label: 'Nom', value: employee.nom },
    { label: 'Email', value: employee.email },
    { label: 'Téléphone', value: employee.telephone },
    {
      label: 'Adresse postale',
      value: [
        employee.adresse,
        employee.complement_adresse,
        [employee.code_postal, employee.ville].filter(Boolean).join(' '),
        employee.pays,
      ].filter(Boolean).join('\n'),
    },
  ] : [];
  const reactivations = (employeeDetails.currentEmploye?.reactivations_at ?? [])
    .map((timestamp) => ({ timestamp, label: reactivationDateFormat.format(new Date(timestamp)) }))
    .reverse();
  const navigateBack = useCallback((): void => {
    navigate('/operations/employes');
  }, [navigate]);

  return {
    ...employeeDetails,
    onboarding,
    personalInformation,
    reactivations,
    navigateBack,
  };
}

export type EmployeeDetailsViewModel = ReturnType<typeof useEmployeeDetailsView>;
