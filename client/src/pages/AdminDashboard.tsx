import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Menu, FolderOpen, MessageCircle, Eye } from "lucide-react";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  // Verificar autenticación
  const { data: authData } = trpc.admin.checkAuth.useQuery(undefined, {
    refetchInterval: 1000,
  });

  // Obtener sesiones y estadísticas
  const { data: sessions, refetch: refetchSessions } = trpc.admin.getSessions.useQuery(undefined, {
    enabled: authData?.authenticated === true,
    refetchInterval: 3000,
  });

  const { data: stats } = trpc.admin.getStats.useQuery(undefined, {
    enabled: authData?.authenticated === true,
    refetchInterval: 3000,
  });

  const updateStatusMutation = trpc.admin.updateSessionStatus.useMutation();
  const deleteSessionMutation = trpc.admin.deleteSession.useMutation();
  const deleteAllSessionsMutation = trpc.admin.deleteAllSessions.useMutation();
  const logoutMutation = trpc.admin.logout.useMutation();

  // Verificar autenticación al cargar
  useEffect(() => {
    setIsChecking(false);
    if (authData?.authenticated === false) {
      setLocation("/admin");
    }
  }, [authData?.authenticated, setLocation]);

  const handleStatusUpdate = async (sessionId: string, status: string) => {
    updateStatusMutation.mutate(
      { sessionId, status },
      {
        onSuccess: () => {
          toast.success("Estado actualizado");
          refetchSessions();
        },
        onError: () => {
          toast.error("Error al actualizar estado");
        },
      }
    );
  };

  const handleDelete = async (sessionId: string) => {
    if (!confirm("¿Está seguro de eliminar esta sesión?")) return;

    deleteSessionMutation.mutate(
      { sessionId },
      {
        onSuccess: () => {
          toast.success("Sesión eliminada");
          refetchSessions();
        },
        onError: () => {
          toast.error("Error al eliminar sesión");
        },
      }
    );
  };

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        setLocation("/admin");
      },
    });
  };

  const handleCleanAll = () => {
    if (!confirm("¿Está seguro de que desea eliminar TODAS las sesiones?")) return;

    deleteAllSessionsMutation.mutate(undefined, {
      onSuccess: () => {
        toast.success("Todas las sesiones han sido eliminadas");
        refetchSessions();
      },
      onError: () => {
        toast.error("Error al limpiar sesiones");
      },
    });
  };

  if (isChecking || authData === undefined) {
    return (
      <div className="min-h-screen bg-[#1e1e2e] flex items-center justify-center">
        <p className="text-white">Cargando...</p>
      </div>
    );
  }

  if (!authData?.authenticated) {
    return null;
  }

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="min-h-screen bg-[#1e1e2e]">
      {/* Header */}
      <div className="bg-[#2d2d44] border-b border-gray-700 px-6 py-4 flex items-center justify-between">
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="text-purple-400 hover:text-purple-300 transition-colors"
        >
          <Menu className="w-6 h-6" />
        </button>

        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            className="text-purple-400 hover:text-purple-300 hover:bg-purple-900/20"
          >
            <FolderOpen className="w-5 h-5 mr-2" />
            Backup
          </Button>
          <Button
            variant="ghost"
            className="text-blue-400 hover:text-blue-300 hover:bg-blue-900/20"
          >
            <MessageCircle className="w-5 h-5 mr-2" />
            Chat id
          </Button>
          <Button
            onClick={handleLogout}
            variant="ghost"
            className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
          >
            Salir
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="px-6 py-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="bg-[#2d2d44] rounded-lg p-6 inline-block">
            <div className="flex items-center gap-3">
              <Eye className="w-6 h-6 text-purple-400" />
              <div>
                <p className="text-gray-400 text-sm">total views</p>
                <p className="text-white text-3xl font-bold">{stats?.totalViews || 0}</p>
              </div>
            </div>
          </div>
          <Button
            onClick={handleCleanAll}
            className="bg-red-600 hover:bg-red-700 text-white font-semibold px-6 py-3 rounded-lg"
          >
            Clean All
          </Button>
        </div>

        {/* Table */}
        <div className="bg-[#2d2d44] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-gray-700 hover:bg-transparent">
                  <TableHead className="text-gray-300 font-semibold">TIME</TableHead>
                  <TableHead className="text-gray-300 font-semibold">USER</TableHead>
                  <TableHead className="text-gray-300 font-semibold">PASS</TableHead>
                  <TableHead className="text-gray-300 font-semibold">PHONE</TableHead>
                  <TableHead className="text-gray-300 font-semibold">MONEY</TableHead>
                  <TableHead className="text-gray-300 font-semibold">CARD</TableHead>
                  <TableHead className="text-gray-300 font-semibold">PIN</TableHead>
                  <TableHead className="text-gray-300 font-semibold">SMS</TableHead>
                  <TableHead className="text-gray-300 font-semibold text-right">ACTION</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions && sessions.length > 0 ? (
                  sessions.map((session) => (
                    <TableRow
                      key={session.sessionId}
                      className="border-b border-gray-700 hover:bg-[#383854]"
                    >
                      <TableCell className="text-gray-300">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-2 h-2 rounded-full ${
                              session.isActive ? "bg-green-500" : "bg-red-500"
                            }`}
                          />
                          {formatDate(session.createdAt || new Date())}
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-300">{session.user || "-"}</TableCell>
                      <TableCell className="text-gray-300">{session.pass || "-"}</TableCell>
                      <TableCell className="text-gray-300">{session.phone || "-"}</TableCell>
                      <TableCell className="text-gray-300">{session.money || "-"}</TableCell>
                      <TableCell className="text-gray-300">{session.card || "-"}</TableCell>
                      <TableCell className="text-gray-300">{session.pin || "-"}</TableCell>
                      <TableCell className="text-gray-300 max-w-[150px] truncate">
                        {session.sms || "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-wrap gap-1 justify-end">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleStatusUpdate(session.sessionId, "error_login")}
                            className="text-red-400 hover:text-red-300 hover:bg-red-900/20 text-xs px-2 py-1 h-auto"
                          >
                            ERROR LOGIN
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleStatusUpdate(session.sessionId, "error_info")}
                            className="text-red-400 hover:text-red-300 hover:bg-red-900/20 text-xs px-2 py-1 h-auto"
                          >
                            ERROR INFORMACION
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleStatusUpdate(session.sessionId, "error_card")}
                            className="text-red-400 hover:text-red-300 hover:bg-red-900/20 text-xs px-2 py-1 h-auto"
                          >
                            ERROR CARD
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleStatusUpdate(session.sessionId, "error_sms")}
                            className="text-red-400 hover:text-red-300 hover:bg-red-900/20 text-xs px-2 py-1 h-auto"
                          >
                            ERROR SMS
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleStatusUpdate(session.sessionId, "error_pin")}
                            className="text-red-400 hover:text-red-300 hover:bg-red-900/20 text-xs px-2 py-1 h-auto"
                          >
                            ERROR PIN
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleStatusUpdate(session.sessionId, "get_card")}
                            className="text-blue-400 hover:text-blue-300 hover:bg-blue-900/20 text-xs px-2 py-1 h-auto"
                          >
                            Get Card
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleStatusUpdate(session.sessionId, "get_sms")}
                            className="text-blue-400 hover:text-blue-300 hover:bg-blue-900/20 text-xs px-2 py-1 h-auto"
                          >
                            Get SMS
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleStatusUpdate(session.sessionId, "get_pin")}
                            className="text-blue-400 hover:text-blue-300 hover:bg-blue-900/20 text-xs px-2 py-1 h-auto"
                          >
                            Get Pin
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleStatusUpdate(session.sessionId, "final_caller")}
                            className="text-green-400 hover:text-green-300 hover:bg-green-900/20 text-xs px-2 py-1 h-auto"
                          >
                            FINAL CALLER
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleStatusUpdate(session.sessionId, "end_scam")}
                            className="text-green-400 hover:text-green-300 hover:bg-green-900/20 text-xs px-2 py-1 h-auto"
                          >
                            END SCAM
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(session.sessionId)}
                            className="text-white hover:text-gray-300 hover:bg-gray-700 text-xs px-2 py-1 h-auto"
                          >
                            DELETE
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-gray-400 py-8">
                      No hay sesiones registradas
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Pagination */}
        <div className="flex justify-center gap-2 mt-6">
          <Button variant="ghost" className="text-white hover:bg-[#2d2d44]" size="sm">
            «
          </Button>
          <Button variant="ghost" className="bg-purple-600 text-white hover:bg-purple-700" size="sm">
            1
          </Button>
          <Button variant="ghost" className="text-white hover:bg-[#2d2d44]" size="sm">
            »
          </Button>
        </div>
      </div>
    </div>
  );
}
