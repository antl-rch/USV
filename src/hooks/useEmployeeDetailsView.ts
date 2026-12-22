import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useEmployeeOnboarding } from './useEmployeeOnboarding.ts';
import { useEmployeeDetails } from './useEmployeeDetails.ts';
import { useUserContext } from './useUserContext.ts';
import { getEmployeSocialSecurityNumberService } from '../API/services/index.ts';
import { ACCESS_MANAGEMENT_PERMISSION, hasAccessToSection } from '../utils/scripts/index.ts';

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
  const employeeId = employee?.id_employe;
  const { user } = useUserContext();
  const canReadSocialSecurityNumber = hasAccessToSection(user, ACCESS_MANAGEMENT_PERMISSION);
  const [socialSecurityNumber, setSocialSecurityNumber] = useState<{
    employeeId: number;
    value: string | null;
  }>();

  useEffect(() => {
    if (!employeeId || !canReadSocialSecurityNumber) return;
    let active = true;
    void getEmployeSocialSecurityNumberService(employeeId).then((value) => {
      if (active) setSocialSecurityNumber({ employeeId, value });
    }).catch(() => {
      if (active) setSocialSecurityNumber({ employeeId, value: 'Indisponible' });
    });
    return () => { active = false; };
  }, [employeeId, canReadSocialSecurityNumber]);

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
  if (employee && canReadSocialSecurityNumber) {
    personalInformation.push({
      label: 'Numéro de sécurité sociale',
      value: socialSecurityNumber && socialSecurityNumber.employeeId === employee.id_employe
        ? socialSecurityNumber.value ?? undefined
        : 'Chargement…',
    });
  }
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
