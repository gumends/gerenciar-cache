"use client";

import { useState } from "react";
import {
  Box,
  Button,
  Input,
  Typography,
  Table,
  Sheet,
  CircularProgress,
  Snackbar,
  IconButton,
  Modal,
  ModalDialog,
  ModalClose,
  CssVarsProvider,
  useColorScheme,
} from "@mui/joy";
import { Trash2, Search, Save, Sun, Moon } from "lucide-react";

function ThemeToggle() {
  const { mode, setMode } = useColorScheme();
  return (
    <IconButton
      variant="plain"
      color="neutral"
      onClick={() => setMode(mode === "dark" ? "light" : "dark")}
      sx={{ ml: "auto" }}
    >
      {mode === "dark" ? <Sun size={18} /> : <Moon size={18} />}
    </IconButton>
  );
}

function RedisManagerContent() {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState("");
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [openModal, setOpenModal] = useState(false);
  const [editKey, setEditKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>("");
  const [host, setHost] = useState("");
  const [port, setPort] = useState("");

  async function handleSearch() {
    if (!search) return;
    setLoading(true);
    const res = await fetch(
      `/api/redis?key=${search}&host=${host}&port=${port}`
    );
    const data = await res.json();
    setResults(data);
    setLoading(false);
  }

  async function handleDelete(key: string) {
    const res = await fetch(
      `/api/redis?key=${key}&host=${host}&port=${port}`,
      { method: "DELETE" }
    );
    const data = await res.json();
    setSnackbar(data.message || data.error);
    setConfirmKey(null);
    handleSearch();
  }

  async function saveToClipboard(value: string, key: string) {
    const res = await fetch(
      `/api/redis?key=${key}&host=${host}&port=${port}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value }),
      }
    );
    const data = await res.json();
    setSnackbar(data.message || data.error);
    handleSearch();
  }

  return (
    <Sheet
      variant="soft"
      sx={{
        p: 4,
        minHeight: "100vh",
        bgcolor: "background.body",
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
        <Typography level="h3" fontWeight={700}>
          Gerenciador de Cache Redis
        </Typography>
        <ThemeToggle />
      </Box>

      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, mb: 3 }}>
        <Input
          sx={{ flex: 1, minWidth: 260 }}
          placeholder="Host"
          value={host}
          onChange={(e) => setHost(e.target.value)}
        />
        <Input
          sx={{ width: 120 }}
          placeholder="Porta"
          value={port}
          onChange={(e) => setPort(e.target.value)}
        />
      </Box>
      <Sheet variant="soft" sx={{ pt: 1, borderRadius: 'sm' }}>
        <Table
          stripe="odd"
          hoverRow
          sx={{ captionSide: 'top', '& tbody': { bgcolor: 'background.surface' } }}
        >
          <caption>
            <Box sx={{ display: "flex", gap: 2 }}>
              <Input
                placeholder="Buscar chave..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                startDecorator={<Search size={18} />}
                sx={{ flex: 1 }}
              />
              <Button
                variant="solid"
                color="primary"
                onClick={handleSearch}
                disabled={loading}
              >
                {loading ? <CircularProgress size="sm" /> : "Buscar"}
              </Button>
            </Box>
          </caption>
          <thead>
            <tr>
              <th style={{ width: '50%' }}>Chave</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={3}>
                  <Box sx={{ textAlign: "center", py: 4 }}>
                    <CircularProgress />
                  </Box>
                </td>
              </tr>
            )}
            {!loading &&
              results.map((r) => (
                <tr key={r.key}>
                  <td>
                    <Typography fontWeight={500}>{r.key}</Typography>
                  </td>
                  <td colSpan={2}>
                    <IconButton
                      variant="soft"
                      color="danger"
                      onClick={() => setConfirmKey(r.key)}
                    >
                      <Trash2 size={18} />
                    </IconButton>
                    <IconButton
                      variant="soft"
                      color="primary"
                      sx={{ ml: 2 }}
                      onClick={() => {
                        setEditKey(r.key);
                        setEditValue(JSON.stringify(r.value, null, 2));
                        setOpenModal(true);
                      }}
                    >
                      <Save size={18} />
                    </IconButton>
                  </td>
                </tr>
              ))}
            {!loading && results.length === 0 && (
              <tr>
                <td colSpan={3}>
                  <Typography sx={{ textAlign: "center", mt: 3 }}>
                    Nenhuma chave encontrada.
                  </Typography>
                </td>
              </tr>
            )}
          </tbody>
        </Table>
      </Sheet>
      <Snackbar
        open={!!snackbar}
        autoHideDuration={4000}
        onClose={() => setSnackbar("")}
      >
        {snackbar}
      </Snackbar>

      <Modal open={openModal} onClose={() => setOpenModal(false)}>
        <ModalDialog
          variant="outlined"
          color="primary"
          sx={{
            p: 3,
            width: "100%",
            maxWidth: 800,
            maxHeight: "100%",
            overflowY: "auto",
          }}
        >
          <ModalClose />
          <Typography level="h4" mb={1}>
            Manipular Cache
          </Typography>
          <Box
            component="textarea"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            sx={{
              height: "60vh",
              p: 1.5,
              borderRadius: "md",
              border: "1px solid",
              borderColor: "neutral.outlinedBorder",
              backgroundColor: "background.level2",
              fontFamily: "monospace",
              fontSize: 13,
              lineHeight: 1.5,
              resize: "none",
              overflowY: "auto",
            }}
          />
          <Box sx={{ display: "flex", gap: 2, justifyContent: "end", mt: 2 }}>
            <Button variant="plain" onClick={() => setOpenModal(false)}>
              Cancelar
            </Button>
            <Button
              variant="solid"
              color="primary"
              onClick={() => {
                saveToClipboard(editValue, editKey!);
                setOpenModal(false);
              }}
            >
              Salvar
            </Button>
          </Box>
        </ModalDialog>
      </Modal>

      <Modal open={!!confirmKey} onClose={() => setConfirmKey(null)}>
        <ModalDialog variant="outlined" color="danger" sx={{ p: 3 }}>
          <ModalClose />
          <Typography level="h4" mb={1}>
            Excluir chave
          </Typography>
          <Typography>
            Tem certeza que deseja remover <b>{confirmKey}</b>?
          </Typography>
          <Box sx={{ display: "flex", gap: 2, mt: 3, justifyContent: "end" }}>
            <Button variant="plain" onClick={() => setConfirmKey(null)}>
              Cancelar
            </Button>
            <Button
              variant="solid"
              color="danger"
              onClick={() => handleDelete(confirmKey!)}
            >
              Excluir
            </Button>
          </Box>
        </ModalDialog>
      </Modal>
    </Sheet>
  );
}

export default function RedisManager() {
  return (
    <CssVarsProvider defaultMode="dark">
      <RedisManagerContent />
    </CssVarsProvider>
  );
}
