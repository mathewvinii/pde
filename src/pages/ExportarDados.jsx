import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Download, CheckCircle, AlertCircle, Loader2, Database } from "lucide-react";

const ENTITIES = [
  "Revenda", "Client", "Evaluation", "CustomForm", "CustomFormResponse",
  "FotografiaSucesso", "Criteria", "Canal", "Criterio", "TipoUsuario",
  "Cargo", "PrioritizationMatrix", "Agenda", "Notificacao", "Tarefa",
  "PaymentRecord", "AuditLog", "InsightReport", "PlanoAcao", "RotaAssessment",
  "MaterialMerch", "EstoqueRevenda", "EstoqueMovimentacao", "SolicitacaoMaterial",
  "SolicitacaoItem", "Concorrente", "ProdutoConcorrente", "PrecoConcorrente",
  "VisibilidadeConcorrente", "ContratoConcorrente", "JornadaVendedor",
  "AIConfig", "AgentConfig"
];

export default function ExportarDados() {
  const [status, setStatus] = useState({});
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [exportData, setExportData] = useState(null);
  const [done, setDone] = useState(false);

  const runExport = async () => {
    setLoading(true);
    setDone(false);
    setExportData(null);
    setStatus({});
    setProgress(0);

    const result = {};
    let completed = 0;

    for (const entity of ENTITIES) {
      setStatus(prev => ({ ...prev, [entity]: "loading" }));
      try {
        const records = await base44.entities[entity].list();
        result[entity] = records;
        setStatus(prev => ({ ...prev, [entity]: { state: "ok", count: records.length } }));
      } catch (err) {
        result[entity] = [];
        setStatus(prev => ({ ...prev, [entity]: { state: "error", msg: err.message } }));
      }
      completed++;
      setProgress(Math.round((completed / ENTITIES.length) * 100));
    }

    result._exportInfo = {
      exportedAt: new Date().toISOString(),
      totalEntities: ENTITIES.length,
      app: "PDE - Trade Vision"
    };

    setExportData(result);
    setLoading(false);
    setDone(true);
  };

  const downloadJSON = (entityName) => {
    if (!exportData) return;
    const data = entityName === "ALL" ? exportData : { [entityName]: exportData[entityName] };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = entityName === "ALL"
      ? `pde_export_completo_${new Date().toISOString().split("T")[0]}.json`
      : `${entityName}_${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Database className="w-6 h-6" style={{ color: '#2563EB' }} />
          Exportar Dados do App
        </h1>
        <p className="text-slate-500 mt-1">
          Exporte todos os dados das entidades em formato JSON para importar em outro app.
        </p>
      </div>

      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <Button
             onClick={runExport}
             disabled={loading}
             style={{ background: '#2563EB' }}
             className="hover:opacity-90"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Exportando...</>
              ) : (
                <><Download className="w-4 h-4 mr-2" /> Iniciar Exportação</>
              )}
            </Button>

            {done && (
              <Button
                onClick={() => downloadJSON("ALL")}
                variant="outline"
                className="border-green-500 text-green-600 hover:bg-green-50"
              >
                <Download className="w-4 h-4 mr-2" />
                Baixar Export Completo (.json)
              </Button>
            )}
          </div>

          {loading && (
            <div className="mt-4">
              <div className="flex justify-between text-sm text-slate-500 mb-1">
                <span>Exportando entidades...</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          )}
        </CardContent>
      </Card>

      {Object.keys(status).length > 0 && (
        <div className="grid gap-2">
          {ENTITIES.map(entity => {
            const s = status[entity];
            if (!s) return null;

            const isLoading = s === "loading";
            const isOk = s?.state === "ok";
            const isError = s?.state === "error";

            return (
              <Card key={entity} className="border-0 shadow-sm">
                <CardContent className="py-3 px-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {isLoading && <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />}
                      {isOk && <CheckCircle className="w-4 h-4 text-green-500" />}
                      {isError && <AlertCircle className="w-4 h-4 text-red-500" />}
                      <span className="font-medium text-slate-700 text-sm">{entity}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {isOk && (
                        <>
                          <Badge variant="secondary" className="text-xs">
                            {s.count} registros
                          </Badge>
                          {done && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 px-2 text-xs"
                              onClick={() => downloadJSON(entity)}
                            >
                              <Download className="w-3 h-3 mr-1" />
                              JSON
                            </Button>
                          )}
                        </>
                      )}
                      {isError && (
                        <span className="text-xs text-red-500">{s.msg}</span>
                      )}
                      {isLoading && (
                        <span className="text-xs text-slate-400">Carregando...</span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {done && (
        <Card className="mt-4 border-green-200 bg-green-50">
          <CardContent className="py-4 px-4">
            <div className="flex items-center gap-2 text-green-700">
              <CheckCircle className="w-5 h-5" />
              <span className="font-semibold">Exportação concluída!</span>
            </div>
            <p className="text-sm text-green-600 mt-1">
              Clique em "Baixar Export Completo" para obter o arquivo JSON com todos os dados.
              Você também pode baixar entidade por entidade individualmente.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}