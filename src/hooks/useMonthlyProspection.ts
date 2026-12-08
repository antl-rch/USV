import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  downloadMonthlyProspectionReport,
  getMonthlyProspectionCampaigns,
  getMonthlyProspectionReport,
} from "../API/services/index.ts";
import type { MonthlyProspectionModel } from "../API/models/index.ts";
import type { MonthlyProspectionCampaign } from "../utils/types/index.ts";
import {
  formatMonthlyCommercialMonth,
  getMonthlyCommercialMonth,
  monthlyProspectionWeeks,
} from "../utils/scripts/index.ts";

const message = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;
export function useMonthlyProspection() {
  const navigate = useNavigate();
  const [campaigns, setCampaigns] = useState<MonthlyProspectionCampaign[]>([]);
  const [directoryRevision, setDirectoryRevision] = useState(0);
  const [directory, setDirectory] = useState<{
    revision: number;
    error: string | null;
  } | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const currentMonth = getMonthlyCommercialMonth("current");
  const [month, setMonth] = useState(() =>
    getMonthlyCommercialMonth("current"),
  );
  const [week, setWeek] = useState("");
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    model: MonthlyProspectionModel | null;
    error: string | null;
  } | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const key = `${selectedId}:${month}:${week}:${revision}`;
  const model = result?.key === key ? result.model : null;
  const latestId = useRef<string | null>(null);
  useEffect(() => {
    latestId.current = model?.report.id ?? null;
  }, [model]);
  useEffect(() => {
    let active = true;
    getMonthlyProspectionCampaigns()
      .then((data) => {
        if (active) {
          setCampaigns(data);
          setDirectory({ revision: directoryRevision, error: null });
        }
      })
      .catch((error: unknown) => {
        if (active)
          setDirectory({
            revision: directoryRevision,
            error: message(error, "Impossible de charger les campagnes."),
          });
      });
    return () => {
      active = false;
    };
  }, [directoryRevision]);
  useEffect(() => {
    let active = true;
    if (selectedId === null || !month) return;
    getMonthlyProspectionReport(selectedId, month, week)
      .then((report) => {
        if (active) setResult({ key, model: report, error: null });
      })
      .catch((error: unknown) => {
        if (active)
          setResult({
            key,
            model: null,
            error: message(error, "Impossible de charger le rapport."),
          });
      });
    return () => {
      active = false;
    };
  }, [selectedId, month, week, key]);
  const selectCampaign = (id: number | null) => {
    latestId.current = null;
    setSelectedId(id);
    setExportError(null);
  };
  const selectMonth = (value: string) => {
    latestId.current = null;
    setMonth(value);
    setWeek("");
    setExportError(null);
  };
  const selectWeek = (value: string) => {
    latestId.current = null;
    setWeek(value);
    setExportError(null);
  };
  const refresh = () => {
    latestId.current = null;
    setRevision((value) => value + 1);
    setExportError(null);
  };
  const exportReport = async () => {
    if (!model || exportingId) return;
    const report = model;
    setExportingId(report.report.id);
    setExportError(null);
    try {
      const blob = await downloadMonthlyProspectionReport(
        report.report.campaign.id,
        report.report.id,
      );
      if (latestId.current !== report.report.id) return;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = report.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error: unknown) {
      if (latestId.current === report.report.id)
        setExportError(message(error, "Impossible d’exporter le rapport."));
    } finally {
      setExportingId(null);
    }
  };
  return {
    campaignOptions: campaigns.map((c) => ({ value: c.id, label: c.name })),
    selectedId,
    selectCampaign,
    month,
    monthOptions: Array.from({length: (Number(currentMonth.slice(0,4))-1900)*12+Number(currentMonth.slice(5,7))}, (_,i) => { const date=new Date(Date.UTC(Number(currentMonth.slice(0,4)),Number(currentMonth.slice(5,7))-1-i,1)); const value=date.toISOString().slice(0,7); return {value,label:formatMonthlyCommercialMonth(value)}; }),
    currentMonth,
    selectMonth,
    week,
    selectWeek,
    weekOptions: [{value:"",label:"Tout le mois à ce jour"}, ...monthlyProspectionWeeks(month)],
    showWeeks: month === currentMonth,
    directoryLoading: directory?.revision !== directoryRevision,
    directoryError:
      directory?.revision === directoryRevision ? directory.error : null,
    retryDirectory: () => setDirectoryRevision((value) => value + 1),
    loading: selectedId !== null && !!month && result?.key !== key,
    error: result?.key === key ? result.error : null,
    model,
    periodLabel: model?.periodLabel ?? formatMonthlyCommercialMonth(month),
    refresh,
    exportReport,
    exportError,
    exporting: exportingId !== null,
    exportDisabled: !model || exportingId !== null,
    navigateBack: () => void navigate("/operations/statistiques"),
  };
}
export type MonthlyProspectionViewModel = ReturnType<
  typeof useMonthlyProspection
>;
