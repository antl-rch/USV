import { useState, useCallback, useEffect } from 'react';
import { getAllEmployesService, deactivateEmployeService, updateEmployeService } from '../API/services/index.ts';
import { confirm, showError } from '../utils/services/index.ts';
import type { Employe, EmployeFilter } from '../utils/types/index.ts';

export function useEmployes() {
  const [employes, setEmployes] = useState<Employe[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await getAllEmployesService();
      setEmployes(data.map(m => m.toJSON ? m.toJSON() : m as unknown as Employe));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement des employés');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleActive = useCallback(async (employee: Employe) => {
    const action = employee.actif ? 'Désactiver' : 'Réactiver';
    if (!await confirm(`${action} l'employé ${employee.prenom} ${employee.nom} ?`, 'Confirmation')) return;
    try {
      if (employee.actif) {
        await deactivateEmployeService(employee.id_employe);
      } else {
        await updateEmployeService(employee.id_employe, { actif: true });
      }
      await load();
    } catch (err) {
      await showError(err instanceof Error ? err.message : `Impossible de ${action.toLowerCase()} l'employé`, 'Erreur');
    }
  }, [load]);

  const filter = useCallback((employe: Employe, filterValue: EmployeFilter) => {
    if (filterValue === 'tous') return true;
    if (filterValue === 'actifs') return employe.actif;
    return !employe.actif;
  }, []);

  return { employes, isLoading, error, load, toggleActive, filter };
}
