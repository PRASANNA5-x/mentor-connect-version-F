import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth-context";
import { ResponsiveLayout } from "@/components/mentor-connect/ResponsiveLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, Calendar, ShieldCheck, RefreshCw, Ban, UserCheck, History, XCircle, ChevronLeft, ChevronRight, LogOut, FileText, Plus, Trash2, Save } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";

export default function AdminDashboard() {
  type AdminUser = {
    _id: string;
    name: string;
    email: string;
    role: string;
    isActive?: boolean;
    linkedinProfile?: string;
    officeIdCardUrl?: string;
  };

  type AdminSession = {
    _id: string;
    student?: { name?: string };
    mentor?: { name?: string };
    start: string;
    status: string;
  };

  type AuditLogEntry = {
    _id: string;
    action: string;
    createdAt: string;
    details: string;
    actorId?: { name?: string };
  };

  type UserCounts = {
    mentors: number;
    students: number;
  };

  type CmsFaq = {
    _id?: string;
    question: string;
    answer: string;
  };

  type CmsState = {
    heroTitle: string;
    heroSubtitle: string;
    announcementEnabled: boolean;
    announcementText: string;
    announcementLink: string;
    faqs: CmsFaq[];
  };

  const [activeTab, setActiveTab] = useState<"users" | "sessions" | "cms">("users");
  const [userState, setUserState] = useState<{ data: AdminUser[]; page: number; totalPages: number }>({ data: [], page: 1, totalPages: 1 });
  const [sessionState, setSessionState] = useState<{ data: AdminSession[]; page: number; totalPages: number }>({ data: [], page: 1, totalPages: 1 });
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [userCounts, setUserCounts] = useState<UserCounts>({ mentors: 0, students: 0 });
  const [cms, setCms] = useState<CmsState>({
    heroTitle: "",
    heroSubtitle: "",
    announcementEnabled: true,
    announcementText: "",
    announcementLink: "/ai-mentor",
    faqs: [],
  });
  const [cmsSaving, setCmsSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const fetchUsers = async (page = 1) => {
    try {
      const res = await api.get(`/admin/users?page=${page}&limit=5`);
      const data = res.data;
      if (data.success) {
        setUserState({ data: data.data, page: data.page, totalPages: data.totalPages });
      } else {
        toast.error(data.message || "Error fetching users");
      }
    } catch (e) { toast.error("Error fetching users"); }
  };

  const fetchSessions = async (page = 1) => {
    try {
      const res = await api.get(`/admin/sessions?page=${page}&limit=5`);
      const data = res.data;
      if (data.success) {
        setSessionState({ data: data.data, page: data.page, totalPages: data.totalPages });
      } else {
        toast.error(data.message || "Error fetching sessions");
      }
    } catch (e) { toast.error("Error fetching sessions"); }
  };

  const fetchLogs = async () => {
    try {
      const res = await api.get(`/admin/logs`);
      const data = res.data;
      if (data.success) setLogs(data.data);
      else toast.error(data.message || "Error fetching audit logs");
    } catch (e) { console.error("Logs error:", e); }
  };

  const fetchUserCounts = async () => {
    try {
      const firstRes = await api.get(`/admin/users?page=1&limit=50`);
      const firstData = firstRes.data;

      if (!firstData.success) {
        toast.error(firstData.message || "Error fetching user totals");
        return;
      }

      const allUsers: AdminUser[] = [...firstData.data];

      if (firstData.totalPages > 1) {
        const remainingPages = Array.from({ length: firstData.totalPages - 1 }, (_, index) => index + 2);
        const responses = await Promise.all(
          remainingPages.map((page) => api.get(`/admin/users?page=${page}&limit=50`))
        );

        responses.forEach((res) => {
          if (res.data?.success) {
            allUsers.push(...res.data.data);
          }
        });
      }

      setUserCounts({
        mentors: allUsers.filter((user) => user.role === "mentor" && user.isActive).length,
        students: allUsers.filter((user) => user.role === "student" && user.isActive).length,
      });
    } catch (e) {
      toast.error("Error fetching user totals");
    }
  };

  const fetchCms = async () => {
    try {
      const res = await api.get("/cms");
      if (res.data?.success && res.data?.data) {
        const d = res.data.data;
        setCms({
          heroTitle: d.heroTitle || "",
          heroSubtitle: d.heroSubtitle || "",
          announcementEnabled: Boolean(d.announcementEnabled),
          announcementText: d.announcementText || "",
          announcementLink: d.announcementLink || "/ai-mentor",
          faqs: Array.isArray(d.faqs) ? d.faqs : [],
        });
      }
    } catch (e) {
      console.error("CMS fetch error:", e);
    }
  };

  const saveCms = async () => {
    setCmsSaving(true);
    try {
      const res = await api.put("/cms", cms);
      if (res.data?.success) {
        toast.success("CMS content published");
        fetchLogs();
      } else {
        toast.error(res.data?.message || "Failed to save CMS");
      }
    } catch {
      toast.error("Failed to save CMS content");
    } finally {
      setCmsSaving(false);
    }
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    await Promise.all([fetchUsers(), fetchSessions(), fetchLogs(), fetchUserCounts(), fetchCms()]);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const promoteUser = async (userId: string) => {
    const res = await api.put(`/admin/promote/${userId}`);
    const data = res.data;
    if (data.success) {
      toast.success("User promoted to Admin");
      fetchData();
    } else toast.error(data.message);
  };

  const toggleUserStatus = async (userId: string) => {
    const res = await api.put(`/admin/users/${userId}/status`);
    const data = res.data;
    if (data.success) {
      toast.success(data.message);
      await Promise.all([fetchUsers(userState.page), fetchUserCounts(), fetchLogs()]);
    } else toast.error(data.message);
  };

  const cancelSession = async (sessionId: string) => {
    const res = await api.put(`/admin/sessions/${sessionId}/cancel`);
    const data = res.data;
    if (data.success) {
      toast.success("Session cancelled");
      fetchSessions(sessionState.page);
      fetchLogs();
    } else toast.error(data.message);
  };

  return (
    <ResponsiveLayout>
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-10 animate-fade-in">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-h1 text-foreground flex items-center gap-3">
            Admin Panel <ShieldCheck className="text-primary" size={32} />
          </h1>
          <div className="flex flex-col items-end gap-3">
            <div className="flex items-center gap-3">
              <Button onClick={fetchData} variant="outline" size="sm" disabled={loading} className="gap-2">
                <RefreshCw className={loading ? "animate-spin" : ""} size={16} /> Refresh
              </Button>
              <Button onClick={handleLogout} variant="destructive" size="sm" className="gap-2">
                <LogOut size={16} /> Logout
              </Button>
            </div>
            <div className="flex flex-wrap justify-end gap-3">
              <div className="rounded-lg border border-border/60 bg-card px-4 py-2 text-right shadow-sm">
                <p className="text-xs text-muted-foreground">Approved Mentors</p>
                <p className="text-xl font-semibold text-foreground">{userCounts.mentors}</p>
              </div>
              <div className="rounded-lg border border-border/60 bg-card px-4 py-2 text-right shadow-sm">
                <p className="text-xs text-muted-foreground">Approved Students</p>
                <p className="text-xl font-semibold text-foreground">{userCounts.students}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Admin Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-border pb-3">
          {[
            { id: "users", label: "Users & Approvals", icon: Users },
            { id: "sessions", label: "Sessions & Audit Log", icon: Calendar },
            { id: "cms", label: "CMS (Content Management)", icon: FileText },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id as "users" | "sessions" | "cms")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === id
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground border border-border hover:text-foreground"
              }`}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>

        {activeTab === "users" && (
        /* User Management Section */
        <Card className="border-border/50">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-h3">User Management</CardTitle>
              <CardDescription>Track roles, activity, and suspension status.</CardDescription>
            </div>
            <Users size={24} className="text-muted-foreground opacity-50" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {userState.data.map((u) => (
                  <TableRow key={u._id} className={!u.isActive ? "bg-destructive/5" : ""}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-bold text-foreground">{u.name}</span>
                        <span className="text-xs text-muted-foreground">{u.email}</span>
                        {u.role === "mentor" && (
                          <div className="mt-2 space-y-2">
                            {u.linkedinProfile && (
                              <a
                                href={u.linkedinProfile}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-primary hover:underline break-all"
                              >
                                LinkedIn Profile
                              </a>
                            )}
                            {u.officeIdCardUrl && (
                              <img
                                src={u.officeIdCardUrl}
                                alt={`${u.name} office ID`}
                                className="h-16 w-24 rounded-md object-cover border border-border"
                              />
                            )}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={u.role === 'admin' ? "default" : "secondary"}>
                        {u.role.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {u.isActive ? (
                        <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">Active</Badge>
                      ) : (
                        <Badge variant="secondary" className="text-amber-700 border-amber-200 bg-amber-50">Pending Approval</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {u.role !== 'admin' && (
                          <>
                            <Button size="sm" variant="outline" onClick={() => promoteUser(u._id)} title="Promote to Admin">
                              <ShieldCheck size={14} />
                            </Button>
                            <Button
                              size="sm"
                              variant={u.isActive ? "destructive" : "secondary"}
                              onClick={() => toggleUserStatus(u._id)}
                              title={u.isActive ? "Revoke access" : "Approve user"}
                            >
                              {u.isActive ? <Ban size={14} /> : <UserCheck size={14} />}
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="flex items-center justify-between pt-4">
              <span className="text-xs text-muted-foreground italic">Page {userState.page} of {userState.totalPages}</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={userState.page === 1} onClick={() => fetchUsers(userState.page - 1)}>
                  <ChevronLeft size={16} />
                </Button>
                <Button variant="outline" size="sm" disabled={userState.page === userState.totalPages} onClick={() => fetchUsers(userState.page + 1)}>
                  <ChevronRight size={16} />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
        )}

        {activeTab === "sessions" && (
        /* Sessions & Moderation */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Global Sessions</CardTitle>
              <Calendar size={20} className="text-muted-foreground" />
            </CardHeader>
            <CardContent className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mentorship Participant</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Mod</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sessionState.data.map((s) => (
                    <TableRow key={s._id}>
                      <TableCell className="text-sm">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{s.student?.name}</span>
                          <ChevronRight size={12} className="text-muted-foreground" />
                          <span className="font-medium">{s.mentor?.name}</span>
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-1">
                          {new Date(s.start).toLocaleDateString()} at {new Date(s.start).toLocaleTimeString()}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize text-[10px]">{s.status}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {s.status !== 'cancelled' && s.status !== 'completed' && (
                          <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => cancelSession(s._id)}>
                            <XCircle size={16} />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="flex items-center justify-between pt-2">
                <div className="flex gap-2 ml-auto">
                    <Button variant="ghost" size="sm" disabled={sessionState.page === 1} onClick={() => fetchSessions(sessionState.page - 1)}>
                        <ChevronLeft size={14} />
                    </Button>
                    <Button variant="ghost" size="sm" disabled={sessionState.page === sessionState.totalPages} onClick={() => fetchSessions(sessionState.page + 1)}>
                        <ChevronRight size={14} />
                    </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Audit Viewer */}
          <Card className="lg:col-span-1 border-primary/20 bg-primary/5">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-primary flex items-center gap-2">
                <History size={18} /> Audit Log
              </CardTitle>
            </CardHeader>
            <CardContent className="px-0">
               <div className="max-h-[400px] overflow-y-auto px-6 space-y-4 scrollbar-hide">
                  {logs.map((log) => (
                    <div key={log._id} className="border-l-2 border-primary/30 pl-3 py-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-primary/70">{log.action}</span>
                        <span className="text-[9px] text-muted-foreground">{new Date(log.createdAt).toLocaleTimeString()}</span>
                      </div>
                      <p className="text-xs text-foreground/80 leading-tight italic">"{log.details}"</p>
                      <p className="text-[9px] text-muted-foreground">— by {log.actorId?.name}</p>
                    </div>
                  ))}
                  {logs.length === 0 && <p className="text-center text-xs text-muted-foreground py-10 italic">No recent admin actions recorded.</p>}
               </div>
            </CardContent>
          </Card>
        </div>
        )}

        {activeTab === "cms" && (
          <Card className="border-border/70">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-h3">Content Management System (CMS)</CardTitle>
                <CardDescription>
                  Manage platform hero copy, live announcement banner, and student FAQs without redeploying.
                </CardDescription>
              </div>
              <Button onClick={saveCms} disabled={cmsSaving} className="gap-2">
                <Save size={16} /> {cmsSaving ? "Saving..." : "Publish Changes"}
              </Button>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Hero Title</label>
                  <input
                    value={cms.heroTitle}
                    onChange={(e) => setCms((prev) => ({ ...prev, heroTitle: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-input bg-background text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Announcement Route / Link</label>
                  <input
                    value={cms.announcementLink}
                    onChange={(e) => setCms((prev) => ({ ...prev, announcementLink: e.target.value }))}
                    placeholder="/ai-mentor"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-input bg-background text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Hero Subtitle</label>
                <textarea
                  rows={2}
                  value={cms.heroSubtitle}
                  onChange={(e) => setCms((prev) => ({ ...prev, heroSubtitle: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-input bg-background text-sm"
                />
              </div>

              <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-foreground">Platform Announcement Banner</p>
                    <p className="text-xs text-muted-foreground">Shown at the top of the student home dashboard</p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cms.announcementEnabled}
                      onChange={(e) => setCms((prev) => ({ ...prev, announcementEnabled: e.target.checked }))}
                      className="h-4 w-4 accent-primary"
                    />
                    Enabled
                  </label>
                </div>
                <input
                  value={cms.announcementText}
                  onChange={(e) => setCms((prev) => ({ ...prev, announcementText: e.target.value }))}
                  placeholder="Enter announcement text..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-input bg-background text-sm"
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">Platform FAQs</h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setCms((prev) => ({
                        ...prev,
                        faqs: [...prev.faqs, { question: "", answer: "" }],
                      }))
                    }
                    className="gap-1.5"
                  >
                    <Plus size={14} /> Add FAQ
                  </Button>
                </div>
                <div className="space-y-3">
                  {cms.faqs.map((faq, idx) => (
                    <div key={faq._id || idx} className="p-3.5 rounded-xl border border-border bg-card space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          value={faq.question}
                          onChange={(e) =>
                            setCms((prev) => ({
                              ...prev,
                              faqs: prev.faqs.map((item, i) => (i === idx ? { ...item, question: e.target.value } : item)),
                            }))
                          }
                          placeholder="Question"
                          className="flex-1 px-3 py-2 rounded-lg border border-input bg-background text-sm font-medium"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="text-destructive"
                          onClick={() =>
                            setCms((prev) => ({
                              ...prev,
                              faqs: prev.faqs.filter((_, i) => i !== idx),
                            }))
                          }
                        >
                          <Trash2 size={15} />
                        </Button>
                      </div>
                      <textarea
                        rows={2}
                        value={faq.answer}
                        onChange={(e) =>
                          setCms((prev) => ({
                            ...prev,
                            faqs: prev.faqs.map((item, i) => (i === idx ? { ...item, answer: e.target.value } : item)),
                          }))
                        }
                        placeholder="Answer"
                        className="w-full px-3 py-2 rounded-lg border border-input bg-background text-sm"
                      />
                    </div>
                  ))}
                  {cms.faqs.length === 0 && (
                    <p className="text-xs text-muted-foreground italic">No FAQs added yet.</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </ResponsiveLayout>
  );
}
