// Anzeige im Spiel: ein eigenes, durchklickbares Windows-Fenster über Star Citizen. Kein Zugriff auf das Spiel, keine Tastendrücke an das Spiel.
// Nur sichtbar, solange Star Citizen vorne ist. Ob Streams es zeigen, steht in den Optionen. Nur die beiden gewählten Tasten fragt es in dieser Zeit ab, sonst keine.
'use strict';
const { spawn } = require('child_process');
const TASTEN = Object.fromEntries([...Array(10).keys()].map(n => ['Num ' + n, 0x60 + n]));
const CODE = `$ErrorActionPreference='Stop'
Add-Type -ReferencedAssemblies System.Drawing,System.Windows.Forms -TypeDefinition @'
using System; using System.Drawing; using System.Drawing.Drawing2D; using System.Drawing.Imaging; using System.Drawing.Text; using System.Globalization; using System.Runtime.InteropServices; using System.Text; using System.Threading; using System.Diagnostics; using System.Windows.Forms;
public class Stand { public string art = "", oben = "", unten = "", meldung = ""; public double kurs = double.NaN, ziel = double.NaN, x, y, fx = double.NaN, fy; public bool bremsen; public DateTime bis; public Color farbe = Color.FromArgb(255, 128, 0); public int taste; public bool untenAmBild; public string eingabe; public Zeile[] zeilen; public int taste2; public bool stream; public int leisteOrt; public double rechts = double.NaN, hoch = double.NaN; public string weit = "", name = "", hinweis = ""; public string[] leiste = new string[0]; public readonly Spur marke = new Spur(); }
// Zielmarker in der Landschaft. Die Blickrichtung kommt nur in ganzen Grad und etwa zehnmal je Sekunde: kleine Abweichungen werden gemittelt, große sofort übernommen, dazwischen läuft er mit der gemessenen Bewegung weiter. Maße in Bildhöhen ab Bildmitte
public class Spur {
  public string art = "", name = "", weit = ""; public double x, y; double fx, fy, vx, vy; DateTime letzte; bool neu = true, weg = true;
  public void Nimm(double px, double py, DateTime t) { double dt = (t - letzte).TotalSeconds; letzte = t; if (weg || dt > 0.6 || dt <= 0) { fx = px; fy = py; vx = vy = 0; if (weg || dt > 0.6) neu = true; weg = false; return; } dt = Math.Max(0.03, dt); double rx = px - fx - vx * dt, ry = py - fy - vy * dt, r = Math.Sqrt(rx * rx + ry * ry) * 1440, a = r < 14 ? 0.3 : r < 45 ? 0.6 : 0.95, b = r < 14 ? 0.05 : r < 45 ? 0.3 : 0.6; fx += vx * dt + a * rx; fy += vy * dt + a * ry; vx += b * rx / dt; vy += b * ry / dt; }
  public void Weg() { weg = true; }
  public bool Da(DateTime t) { double alt = (t - letzte).TotalSeconds; if (weg || alt > 0.6) return false; double v = Math.Min(alt, 0.14), zx = fx + vx * v, zy = fy + vy * v; if (neu) { x = zx; y = zy; neu = false; } else { x += (zx - x) * 0.45; y += (zy - y) * 0.45; } return true; }
}
public class Zeile { public string id, name, mehr; public bool ziel, pos; }
// Fenster im Spiel, das erst nach einem Tastendruck Tastatur und Maus bekommt und sie danach dem Spiel zurückgibt
public class Kasten : Form {
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow(); [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int c); [DllImport("user32.dll")] static extern void SwitchToThisWindow(IntPtr h, bool a); [DllImport("user32.dll")] static extern bool SetWindowDisplayAffinity(IntPtr h, uint a);
  [DllImport("user32.dll")] static extern bool ClipCursor(IntPtr r);
  protected IntPtr spiel; protected Action<string> fertig; protected Panel innen = new Panel(); protected bool aktiv, vorbei; protected static readonly Color Hell = Color.FromArgb(255, 245, 235), Dunkel = Color.FromArgb(16, 12, 8);
  protected virtual string Rest() { return ""; }
  protected override CreateParams CreateParams { get { var c = base.CreateParams; c.ExStyle |= 0x80 | 0x8; return c; } }
  protected void Rahmen(Color farbe, float m, Rectangle ort, IntPtr spielFenster, Action<string> f) {
    spiel = spielFenster; fertig = f; AutoScaleMode = AutoScaleMode.None; FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; TopMost = true; BackColor = farbe; int r = Math.Max(2, (int)(2 * m)); Bounds = ort; innen.BackColor = Dunkel; innen.Bounds = new Rectangle(r, r, ort.Width - 2 * r, ort.Height - 2 * r); Controls.Add(innen);
    Deactivate += delegate { if (aktiv) Ende(Rest()); };   // ins Spiel geklickt
  }
  protected Label Text1(string t, Color c, float g, int x, int y, int b, int h) { var l = new Label(); l.UseMnemonic = false; l.Text = t; l.ForeColor = c; l.Font = new Font("Bahnschrift", g, GraphicsUnit.Pixel); l.Bounds = new Rectangle(x, y, b, h); innen.Controls.Add(l); return l; }
  protected virtual Control Erstes() { return innen; }
  // Windows lässt ein Fenster nicht immer nach vorn. Ohne vorgetäuschte Tasten bleiben diese Wege; 0 heißt: keiner ging
  public int Oeffne() {
    SetWindowDisplayAffinity(Handle, Fenster.s.stream ? 0u : 0x11u); Show(); int weg = 0; SetForegroundWindow(Handle); if (Vorn()) weg = 1; if (weg == 0) { ShowWindow(Handle, 6); ShowWindow(Handle, 9); SetForegroundWindow(Handle); if (Vorn()) weg = 2; } if (weg == 0) { SwitchToThisWindow(Handle, true); if (Vorn()) weg = 3; }
    if (weg == 0) { vorbei = true; Close(); return 0; } Activate(); ClipCursor(IntPtr.Zero); Erstes().Focus(); aktiv = true; return weg;
  }
  bool Vorn() { for (int i = 0; i < 6; i++) { Application.DoEvents(); if (GetForegroundWindow() == Handle) return true; Thread.Sleep(25); } return false; }
  public void Ende(string t) { if (vorbei) return; vorbei = true; bool vorn = GetForegroundWindow() == Handle; if (vorn) SetForegroundWindow(spiel); Close(); fertig(t); }
}
public class Eingabe : Kasten {
  public readonly TextBox feld = new TextBox(); protected override string Rest() { return feld.Text; } protected override Control Erstes() { return feld; }
  public Eingabe(string name, Color farbe, float m, int x, int y, IntPtr spielFenster, Action<string> f) {
    int b = (int)(900 * m), h = (int)(150 * m), rand = (int)(18 * m); Rahmen(farbe, m, new Rectangle(x, y, b, h), spielFenster, f); Text1(name, Hell, 24 * m, rand, (int)(10 * m), b - 2 * rand, (int)(34 * m));
    feld.Font = new Font("Bahnschrift", 26 * m, GraphicsUnit.Pixel); feld.MaxLength = 120; feld.BorderStyle = BorderStyle.FixedSingle; feld.BackColor = Color.Black; feld.ForeColor = Hell; feld.Bounds = new Rectangle(rand, (int)(50 * m), innen.Width - 2 * rand, (int)(40 * m)); innen.Controls.Add(feld);
    Text1("Kommentar tippen    Enter speichert    Esc ohne Kommentar zurück ins Spiel", farbe, 19 * m, rand, (int)(104 * m), b - 2 * rand, (int)(30 * m));
    feld.KeyDown += delegate(object q, KeyEventArgs k) { if (k.KeyCode == Keys.Enter) { k.SuppressKeyPress = true; Ende(feld.Text); } else if (k.KeyCode == Keys.Escape) { k.SuppressKeyPress = true; Ende(""); } };
  }
}
// Gespeicherte Merker: anklicken setzt das Ziel, noch einmal beendet es. Löschen fragt einmal nach
public class Liste : Kasten {
  public readonly ListBox liste = new ListBox(); readonly Action<string> sag; readonly float m; readonly Color farbe; int frage = -1; protected override Control Erstes() { return liste; }
  static string B(string t) { return Convert.ToBase64String(Encoding.UTF8.GetBytes(t)); } int Knopf { get { return (int)(150 * m); } }
  public Liste(Zeile[] z, Color farbe, float m, int x, int y, IntPtr spielFenster, Action<string> sag, int taste, Action<string> f) {
    this.m = m; this.farbe = farbe; this.sag = sag; int b = (int)(1000 * m), hoch = (int)(62 * m), n = Math.Max(1, Math.Min(8, z.Length)), h = (int)(64 * m) + n * hoch + (int)(52 * m), rand = (int)(18 * m); Rahmen(farbe, m, new Rectangle(x, y, b, h), spielFenster, f);
    Text1(z.Length == 0 ? "Noch keine Merker gespeichert" : "Meine Merker (" + z.Length + ")", Hell, 26 * m, rand, (int)(14 * m), b - 2 * rand, (int)(36 * m)); Text1("Klick oder Enter: Ziel setzen oder beenden    Entf: löschen    Esc: zurück ins Spiel", farbe, 19 * m, rand, h - (int)(42 * m), b - 2 * rand, (int)(30 * m));
    liste.DrawMode = DrawMode.OwnerDrawFixed; liste.ItemHeight = Math.Min(255, hoch); liste.IntegralHeight = false; liste.BorderStyle = BorderStyle.None; liste.BackColor = Dunkel; liste.ForeColor = Hell; liste.Bounds = new Rectangle(rand, (int)(58 * m), innen.Width - 2 * rand, n * hoch); liste.Items.AddRange(z); innen.Controls.Add(liste);
    int i = Array.FindIndex(z, q => q.ziel); if (z.Length > 0) liste.SelectedIndex = Math.Max(0, i); liste.DrawItem += delegate(object q, DrawItemEventArgs d) { if (d.Index >= 0) Zeichne(d.Graphics, d.Bounds, (Zeile)liste.Items[d.Index], d.Index == liste.SelectedIndex, d.Index == frage); };
    liste.SelectedIndexChanged += delegate { if (frage != liste.SelectedIndex) frage = -1; liste.Invalidate(); };
    liste.MouseClick += delegate(object q, MouseEventArgs k) { int j = liste.IndexFromPoint(k.Location); if (j < 0) return; if (k.X > liste.ClientSize.Width - Knopf) Loesche(j); else Waehle(j); };
    liste.KeyDown += delegate(object q, KeyEventArgs k) { int j = liste.SelectedIndex; if (k.KeyCode == Keys.Escape || (int)k.KeyCode == taste) { k.SuppressKeyPress = true; Ende(""); } else if (k.KeyCode == Keys.Enter && j >= 0) { k.SuppressKeyPress = true; Waehle(j); } else if (k.KeyCode == Keys.Delete && j >= 0) { k.SuppressKeyPress = true; Loesche(j); } };
  }
  void Waehle(int j) { var z = (Zeile)liste.Items[j]; frage = -1; Ende(z.ziel ? "abwahl" : "wahl " + B(z.id)); }
  void Loesche(int j) { if (frage != j) { frage = j; liste.SelectedIndex = j; liste.Invalidate(); return; } var z = (Zeile)liste.Items[j]; frage = -1; sag("loesche " + B(z.id)); liste.Items.RemoveAt(j); if (liste.Items.Count == 0) Ende(""); else liste.SelectedIndex = Math.Min(j, liste.Items.Count - 1); }
  public void Zeichne(Graphics g, Rectangle r, Zeile z, bool an, bool fragt) {
    using (var p = new SolidBrush(an ? Color.FromArgb(58, 36, 16) : Dunkel)) g.FillRectangle(p, r); if (z.ziel) using (var p = new SolidBrush(farbe)) g.FillRectangle(p, r.X, r.Y + 2, (int)(6 * m), r.Height - 4); int x = r.X + (int)(16 * m), b = r.Width - Knopf - (int)(24 * m); var f = TextFormatFlags.EndEllipsis | TextFormatFlags.NoPrefix | TextFormatFlags.SingleLine;
    using (var a = new Font("Bahnschrift", 23 * m, GraphicsUnit.Pixel)) using (var c = new Font("Bahnschrift", 17 * m, GraphicsUnit.Pixel)) { TextRenderer.DrawText(g, (z.ziel ? "Ziel: " : "") + z.name, a, new Rectangle(x, r.Y + (int)(6 * m), b, (int)(30 * m)), z.ziel ? farbe : Hell, f); TextRenderer.DrawText(g, z.mehr + (z.pos ? "" : "  ohne genaue Stelle"), c, new Rectangle(x, r.Y + (int)(35 * m), b, (int)(24 * m)), Color.FromArgb(178, 160, 140), f);
      TextRenderer.DrawText(g, fragt ? "Wirklich?" : "Löschen", c, new Rectangle(r.Right - Knopf, r.Y, Knopf, r.Height), fragt ? Color.FromArgb(255, 80, 90) : Color.FromArgb(178, 160, 140), TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.NoPrefix); }
    using (var p = new Pen(Color.FromArgb(60, 45, 30))) g.DrawLine(p, r.X, r.Bottom - 1, r.Right, r.Bottom - 1);
  }
}
// Durchklickbare Fläche über dem Spiel, nimmt nie den Fokus
public class Flaeche : Form {
  [StructLayout(LayoutKind.Sequential)] protected struct P { public int x, y; public P(int a, int b) { x = a; y = b; } } [StructLayout(LayoutKind.Sequential)] protected struct R { public int l, t, r, b; } [StructLayout(LayoutKind.Sequential, Pack = 1)] struct BF { public byte op, fl, al, fo; }
  [DllImport("user32.dll")] static extern bool UpdateLayeredWindow(IntPtr h, IntPtr d, ref P z, ref P g, IntPtr q, ref P n, int f, ref BF b, int w); [DllImport("user32.dll")] static extern IntPtr GetDC(IntPtr h); [DllImport("user32.dll")] static extern int ReleaseDC(IntPtr h, IntPtr d);
  [DllImport("gdi32.dll")] static extern IntPtr CreateCompatibleDC(IntPtr d); [DllImport("gdi32.dll")] static extern bool DeleteDC(IntPtr d); [DllImport("gdi32.dll")] static extern IntPtr SelectObject(IntPtr d, IntPtr o); [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr o);
  [DllImport("user32.dll")] static extern bool SetWindowDisplayAffinity(IntPtr h, uint a); [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int c); [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr n, int x, int y, int b, int t, uint f);
  bool zu = true; protected override CreateParams CreateParams { get { var c = base.CreateParams; c.ExStyle |= 0x80000 | 0x20 | 0x8 | 0x80 | 0x8000000; return c; } }   // geschichtet, durchklickbar, oben, nicht im Alt+Tab, nimmt nie den Fokus
  protected override bool ShowWithoutActivation { get { return true; } } protected override void SetVisibleCore(bool v) { base.SetVisibleCore(false); }
  public Flaeche() { FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; }
  public bool Frei(bool frei) { return SetWindowDisplayAffinity(Handle, frei ? 0u : 0x11u) || frei; }
  public void Weg() { if (!zu) ShowWindow(Handle, 0); zu = true; }
  public void Schieb(int x, int y) { SetWindowPos(Handle, new IntPtr(-1), x, y, 0, 0, 0x11); }
  public void Zeige(Bitmap b, int x, int y) { IntPtr sch = GetDC(IntPtr.Zero), d = CreateCompatibleDC(sch), hb = b.GetHbitmap(Color.FromArgb(0)), alt = SelectObject(d, hb); P z = new P(x, y), g = new P(b.Width, b.Height), n = new P(0, 0); BF f = new BF(); f.al = 255; f.fo = 1; UpdateLayeredWindow(Handle, sch, ref z, ref g, d, ref n, 0, ref f, 2); SelectObject(d, alt); DeleteObject(hb); DeleteDC(d); ReleaseDC(IntPtr.Zero, sch); if (zu) ShowWindow(Handle, 4); zu = false; SetWindowPos(Handle, new IntPtr(-1), 0, 0, 0, 0, 0x13); }
}
public class Fenster : Flaeche {
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow(); [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p); [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr h, out R r); [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h, ref P p);
  [DllImport("user32.dll")] static extern short GetAsyncKeyState(int t); [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
  public static readonly Stand s = new Stand(); static readonly CultureInfo I = CultureInfo.InvariantCulture; static string programm;
  uint spiel; Kasten offen; IntPtr spielFenster; readonly uint ich = (uint)Process.GetCurrentProcess().Id; bool da, eigen; readonly bool[] gedrueckt = { true, true }; readonly int[] gefragt = { 0, 0 }; DateTime zuletzt; double ist = double.NaN; string gemalt = ""; int takt; R feld; P ecke; readonly Flaeche marke = new Flaeche(), leiste = new Flaeche(); string markeGemalt = "", leisteGemalt = "";
  public Fenster() { Sperre(); var u = new System.Windows.Forms.Timer(); u.Interval = 33; u.Tick += delegate { Takt(); }; u.Start(); var w = new System.Windows.Forms.Timer(); w.Interval = 15; w.Tick += delegate { Marke(); }; w.Start(); }
  // In Streams und Aufnahmen: erst gesperrt, frei nur mit der Einstellung. Kommentarfeld und Liste richten sich beim Öffnen danach
  bool frei; void Sperre() { frei = s.stream; bool a = Frei(frei), b = marke.Frei(frei), c = leiste.Frei(frei); if (!(a && b && c)) Sag("aufnahme"); }
  static void Sag(string t) { Console.WriteLine(t); Console.Out.Flush(); }
  static double Z(string t) { double d; return double.TryParse(t, NumberStyles.Float, I, out d) ? d : double.NaN; } static string T(string t) { return Encoding.UTF8.GetString(Convert.FromBase64String(t)).Trim(); }
  public static bool Nimm(string l) { var a = l.Split(' '); lock (s) { switch (a[0]) { case "K": s.kurs = Z(a[1]); break; case "F": s.eingabe = a[1] == "-" ? "" : T(a[1]); break; case "M": s.meldung = T(a[1]); s.bis = DateTime.Now.AddSeconds(5); break;
    case "E": s.taste = int.Parse(a[1]); s.untenAmBild = a[2] == "1"; s.farbe = ColorTranslator.FromHtml(a[3]); s.taste2 = int.Parse(a[4]); s.stream = a[5] == "1"; s.leisteOrt = a.Length > 6 ? int.Parse(a[6]) : 0; break;
    case "P": if (a[1] == "-") s.marke.Weg(); else { s.marke.Nimm(Z(a[1]), Z(a[2]), DateTime.UtcNow); s.marke.art = T(a[3]); s.marke.name = T(a[4]); s.marke.weit = T(a[5]); } break;
    case "B": s.leiste = new string[a.Length - 1]; for (int i = 1; i < a.Length; i++) s.leiste[i - 1] = T(a[i]); break;
    case "L": var z = new Zeile[a.Length - 1]; for (int i = 1; i < a.Length; i++) { var q = a[i].Split(','); z[i - 1] = new Zeile { id = T(q[0]), name = T(q[1]), mehr = T(q[2]), ziel = q[3] == "1", pos = q[4] == "1" }; } s.zeilen = z; break;
    case "Z": s.art = a[1]; s.oben = T(a[2]); s.unten = T(a[3]); s.ziel = Z(a[4]); s.x = Z(a[5]); s.y = Z(a[6]); s.fx = Z(a[7]); s.fy = Z(a[8]); s.bremsen = a[9] == "1"; s.rechts = Z(a[10]); s.hoch = Z(a[11]); s.weit = T(a[12]); s.name = T(a[13]); s.hinweis = T(a[14]); break; default: return false; } } return true; }
  void Takt() {
    if (frei != s.stream) Sperre();
    if (takt++ % 6 == 0) { IntPtr f = GetForegroundWindow(); uint id; GetWindowThreadProcessId(f, out id); eigen = offen != null && id == ich; if (!eigen && (id != spiel || id == 0)) { string n = ""; try { using (var p = Process.GetProcessById((int)id)) n = p.ProcessName; } catch { } da = n == programm; spiel = da ? id : 0; }
      if (da && !eigen) { ecke = new P(); if (!GetClientRect(f, out feld) || !ClientToScreen(f, ref ecke) || feld.b < 400) da = false; else spielFenster = f; }
      if (!da) { Weg(); leiste.Weg(); gemalt = leisteGemalt = ""; } }
    // Nur diese eine Taste, nur solange das Spiel vorne ist. Angemeldete Tastenkürzel (RegisterHotKey) kommen neben Star Citizen nicht an
    for (int n = 0; n < 2; n++) { int will = da && offen == null ? n == 0 ? s.taste : s.taste2 : 0; if (will > 0) { int k = GetAsyncKeyState(will); bool unten = (k & 0x8001) != 0; if (will != gefragt[n]) unten = true; else if (unten && !gedrueckt[n] && (DateTime.Now - zuletzt).TotalSeconds > 1) { zuletzt = DateTime.Now; Sag(n == 0 ? "taste" : "liste"); } gedrueckt[n] = unten; } gefragt[n] = will; }
    string name; Zeile[] zeilen; lock (s) { name = s.eingabe; if (da || name == "") s.eingabe = null; zeilen = s.zeilen; s.zeilen = null; }
    if (zeilen != null && da && offen == null) { float g = feld.b / 1440f; int hoch = (int)((116 + 62 * Math.Max(1, Math.Min(8, zeilen.Length))) * g); offen = new Liste(zeilen, s.farbe, g, ecke.x + (feld.r - (int)(1000 * g)) / 2, ecke.y + (feld.b - hoch) / 2, spielFenster, Sag, s.taste2, t => { offen = null; if (t != "") Sag(t); }); int w = offen.Oeffne(); if (w == 0) offen = null; Sag("auswahl " + w); }
    if (name == "" && offen is Eingabe) offen.Ende(""); else if (name != null && name != "" && da && offen == null) { float g = feld.b / 1440f; offen = new Eingabe(name, s.farbe, g, ecke.x + (feld.r - (int)(900 * g)) / 2, ecke.y + (int)(feld.b * 0.62), spielFenster, t => { offen = null; Sag(t.Trim() == "" ? "notizleer" : "notiz " + Convert.ToBase64String(Encoding.UTF8.GetBytes(t.Trim()))); }); int weg = offen.Oeffne(); if (weg == 0) offen = null; Sag("eingabe " + weg); }
    if (!da) return; Leiste(); lock (s) { if (double.IsNaN(s.kurs)) ist = double.NaN; else { double d = double.IsNaN(ist) ? 0 : ((s.kurs - ist + 540) % 360 + 360) % 360 - 180; ist = double.IsNaN(ist) || Math.Abs(d) < 0.05 ? s.kurs : (ist + d * 0.4 + 360) % 360; }
      string jetzt = string.Join("|", s.art, s.oben, s.unten, DateTime.Now < s.bis ? s.meldung : "", ist.ToString("0.0"), s.ziel.ToString("0.0"), s.x, s.y, s.fx, s.fy, s.bremsen, s.farbe, s.weit, s.name, s.untenAmBild, feld.r, feld.b, ecke.x, ecke.y); if (jetzt == gemalt) return; gemalt = jetzt; 
      float m = feld.b / 1440f; using (var b = Male(s, ist, m)) Zeige(b, ecke.x + (feld.r - b.Width) / 2, ecke.y + (s.untenAmBild ? (int)(feld.b * 0.80) : (int)(70 * m))); } }
  static void Wort(Graphics g, string t, float gr, float y, Color c, float mx) { using (var f = new Font("Bahnschrift", gr, FontStyle.Regular, GraphicsUnit.Pixel)) Setz(g, t, f, mx, y, c); }
  static void Setz(Graphics g, string t, Font f, float x, float y, Color c) { using (var w = new GraphicsPath(FillMode.Winding)) using (var m = new StringFormat(StringFormat.GenericTypographic)) { m.Alignment = StringAlignment.Center; m.FormatFlags |= StringFormatFlags.NoWrap; w.AddString(t, f.FontFamily, (int)f.Style, f.Size, new PointF(x, y), m); using (var r = new Pen(Color.FromArgb(200, 0, 0, 0), 4)) { r.LineJoin = LineJoin.Round; g.DrawPath(r, w); } using (var p = new SolidBrush(c)) g.FillPath(p, w); } }
  static void Strich(Graphics g, Color c, float d, float x1, float y1, float x2, float y2) { using (var r = new Pen(Color.FromArgb(150, 0, 0, 0), d + 3)) g.DrawLine(r, x1, y1, x2, y2); using (var p = new Pen(c, d)) g.DrawLine(p, x1, y1, x2, y2); }
  static void Dreieck(Graphics g, Color c, float x, float y, float dx, float dy) { var e = new[] { new PointF(x, y), new PointF(x - dx - dy, y + dy - dx), new PointF(x - dx + dy, y + dy + dx) }; if (dx == 0) e = new[] { new PointF(x, y), new PointF(x - 12, y + dy), new PointF(x + 12, y + dy) }; using (var r = new Pen(Color.FromArgb(200, 0, 0, 0), 4)) g.DrawPolygon(r, e); using (var p = new SolidBrush(c)) g.FillPolygon(p, e); }
  public static Bitmap Male(Stand s, double ist, float m) {
    var b = new Bitmap(Math.Max(1, (int)(900 * m)), Math.Max(1, (int)(300 * m)), PixelFormat.Format32bppPArgb); using (var g = Graphics.FromImage(b)) { g.SmoothingMode = SmoothingMode.AntiAlias; g.ScaleTransform(m, m); Color hell = Color.FromArgb(255, 245, 235), f = s.farbe; float y = 0;
      if (s.art == "quantum") { Sprung(g, s, hell, f); y = 104; }
      else if (s.art == "band" && !double.IsNaN(ist)) { string[] n = { "N", "NO", "O", "SO", "S", "SW", "W", "NW" }; float px = 9; Strich(g, Color.FromArgb(150, hell), 1.5f, 50, 62, 850, 62);
        for (int q = (int)Math.Ceiling((ist - 42) / 5) * 5; q <= ist + 42; q += 5) { int w = ((q % 360) + 360) % 360; float x = 450 + (float)((q - ist) * px); if (w % 45 == 0) { Strich(g, hell, 3, x, 40, x, 62); Wort(g, n[w / 45], 26, 6, w == 0 ? f : hell, x); } else if (w % 15 == 0) { Strich(g, hell, 2, x, 46, x, 62); Wort(g, w.ToString("000"), 17, 20, Color.FromArgb(210, hell), x); } else Strich(g, Color.FromArgb(190, hell), 1.5f, x, 53, x, 62); }
        Strich(g, f, 4, 450, 34, 450, 66); if (!double.IsNaN(s.ziel)) { double d = ((s.ziel - ist + 540) % 360 + 360) % 360 - 180; if (d < -42) Dreieck(g, f, 50, 80, -14, 0); else if (d > 42) Dreieck(g, f, 850, 80, 14, 0); else Dreieck(g, f, 450 + (float)(d * px), 68, 0, 22); } y = 98; }
      else if (s.art == "blick") { using (var r = new Pen(Color.FromArgb(150, 0, 0, 0), 5)) g.DrawEllipse(r, 375, 5, 150, 150); using (var r = new Pen(Color.FromArgb(170, hell), 2)) { g.DrawEllipse(r, 375, 5, 150, 150); g.DrawEllipse(r, 439, 69, 22, 22); } Color c = s.bremsen ? Color.FromArgb(255, 60, 70) : f; float x = 450 + 75 * (float)s.x, yy = 80 - 75 * (float)s.y; Strich(g, c, 2, 450, 80, x, yy); using (var p = new SolidBrush(c)) g.FillEllipse(p, x - 8, yy - 8, 16, 16); if (!double.IsNaN(s.fx)) using (var r = new Pen(hell, 2.5f)) g.DrawEllipse(r, 450 + 75 * (float)s.fx - 7, 80 - 75 * (float)s.fy - 7, 14, 14); y = 164; }
      if (s.art != "quantum" && s.oben != "") { Wort(g, s.oben, 27, y, hell, 450); y += 35; } if (s.art != "quantum" && s.unten != "") { Wort(g, s.unten, 23, y, s.bremsen ? Color.FromArgb(255, 60, 70) : f, 450); y += 32; } if (DateTime.Now < s.bis) Wort(g, s.meldung, 25, y, s.meldung.StartsWith("Achtung") ? Color.FromArgb(255, 70, 80) : hell, 450); } return b; }
  // ---- Zielmarker in der Landschaft
  void Marke() {
    bool an = false; lock (s) { an = da && offen == null && s.marke.Da(DateTime.UtcNow); if (an) { float m = feld.b / 1440f; bool drueber = s.marke.y > 0.40; string jetzt = string.Join("|", s.marke.art, s.marke.name, s.marke.weit, s.farbe, m, drueber); int x = ecke.x + feld.r / 2 + (int)Math.Round(s.marke.x * feld.b - 260 * m), y = ecke.y + feld.b / 2 + (int)Math.Round(s.marke.y * feld.b - (drueber ? 130 : 40) * m);
      if (jetzt != markeGemalt) { markeGemalt = jetzt; using (var b = MaleMarke(s, m, drueber)) marke.Zeige(b, x, y); } else marke.Schieb(x, y); } }
    if (!an && markeGemalt != "") { marke.Weg(); markeGemalt = ""; }
  }
  static void Kontur(Graphics g, Color c, float d, GraphicsPath w) { using (var r = new Pen(Color.FromArgb(170, 0, 0, 0), d + 3)) { r.LineJoin = LineJoin.Miter; g.DrawPath(r, w); } using (var p = new Pen(c, d)) g.DrawPath(p, w); }
  // Winkel mit der Spitze bei (x, y), zeigt nach dx, dy; l ist die Länge der Schenkel
  static void Winkel(GraphicsPath w, float x, float y, int dx, int dy, float l) { w.StartFigure(); if (dx != 0) w.AddLines(new[] { new PointF(x - dx * l, y - l), new PointF(x, y), new PointF(x - dx * l, y + l) }); else w.AddLines(new[] { new PointF(x - l, y - dy * l), new PointF(x, y), new PointF(x + l, y - dy * l) }); }
  // 520 x 170, das Zeichen sitzt bei (260, 40), die Schrift darunter oder am unteren Bildrand darüber
  public static Bitmap MaleMarke(Stand s, float m, bool drueber) {
    var b = new Bitmap(Math.Max(1, (int)(520 * m)), Math.Max(1, (int)(170 * m)), PixelFormat.Format32bppPArgb); using (var g = Graphics.FromImage(b)) { g.SmoothingMode = SmoothingMode.AntiAlias; g.ScaleTransform(m, m); Color hell = Color.FromArgb(255, 245, 235), f = s.farbe; float x = 260, y = drueber ? 130 : 40;
      using (var w = new GraphicsPath()) { Winkel(w, x, y - 30, 0, -1, 17); Winkel(w, x, y + 30, 0, 1, 17); Winkel(w, x - 30, y, -1, 0, 6); Winkel(w, x + 30, y, 1, 0, 6); Kontur(g, f, 3.2f, w); }
      using (var w = new GraphicsPath()) { w.AddPolygon(new[] { new PointF(x, y - 16), new PointF(x + 16, y), new PointF(x, y + 16), new PointF(x - 16, y) }); Kontur(g, hell, 2.4f, w); } using (var p = new SolidBrush(f)) g.FillPolygon(p, new[] { new PointF(x, y - 6), new PointF(x + 6, y), new PointF(x, y + 6), new PointF(x - 6, y) });
      using (var w = new GraphicsPath()) { Winkel(w, x - 46, y, -1, 0, 7); Winkel(w, x + 46, y, 1, 0, 7); Kontur(g, f, 2.4f, w); }
      float t = drueber ? 2 : 78; Wort(g, s.marke.art, 19, t, f, x); Wort(g, Kurz(s.marke.name, 34), 25, t + 21, hell, x); Wort(g, s.marke.weit, 23, t + 51, f, x); } return b; }
  static string Kurz(string t, int n) { return t.Length > n ? t.Substring(0, n - 1).Trim() + "…" : t; }
  static void Raute(Graphics g, Color c, float r) { using (var p = new SolidBrush(c)) g.FillPolygon(p, new[] { new PointF(0, -r), new PointF(r, 0), new PointF(0, r), new PointF(-r, 0) }); }
  // ---- Quantenflug: Ziel, Tempo, Restzeit und wie weit die Strecke geschafft ist
  static void Sprung(Graphics g, Stand s, Color hell, Color f) {
    using (var p = new SolidBrush(Color.FromArgb(110, 2, 14, 24))) g.FillRectangle(p, 150, 0, 600, 96); double a = double.IsNaN(s.x) ? 0 : Math.Max(0, Math.Min(1, s.x)); Wort(g, Kurz(s.oben, 44), 23, 6, f, 450); Strich(g, Color.FromArgb(120, hell), 2, 320, 62, 580, 62); Strich(g, f, 5, 320, 62, 320 + 260 * (float)a, 62);
    float x = 320 + 260 * (float)a; using (var p = new SolidBrush(hell)) g.FillPolygon(p, new[] { new PointF(x, 53), new PointF(x + 9, 62), new PointF(x, 71), new PointF(x - 9, 62) }); Wort(g, s.unten, 16, 74, Color.FromArgb(210, hell), 450);
    Wort(g, s.name, 30, 40, hell, 234); Wort(g, "km/s", 16, 74, f, 234); Wort(g, s.weit, 30, 40, hell, 666); Wort(g, "Restzeit", 16, 74, f, 666); }
  // ---- Schmale Zeile am oberen Rand: Leistung, Tageszeit, Reserven. Je Eintrag "Name\tWert"
  void Leiste() { lock (s) { if (s.leiste.Length == 0 || offen != null) { leiste.Weg(); leisteGemalt = ""; return; } string jetzt = string.Join("|", s.leiste) + s.farbe + s.leisteOrt + feld.r + "," + feld.b + "," + ecke.x + "," + ecke.y; if (jetzt == leisteGemalt) return; leisteGemalt = jetzt; float m = feld.b / 1440f; using (var b = MaleLeiste(s, m)) leiste.Zeige(b, ecke.x + (s.leisteOrt == 1 ? (feld.r - b.Width) / 2 : (int)(20 * m)), ecke.y + (int)(12 * m)); } }
  public static Bitmap MaleLeiste(Stand s, float m) {
    Color hell = Color.FromArgb(255, 245, 235); using (var a = new Font("Bahnschrift", 15, FontStyle.Regular, GraphicsUnit.Pixel)) using (var c = new Font("Bahnschrift", 20, FontStyle.Regular, GraphicsUnit.Pixel)) using (var k = new StringFormat(StringFormat.GenericTypographic)) { k.FormatFlags |= StringFormatFlags.NoWrap; float[] n = new float[s.leiste.Length], w = new float[s.leiste.Length]; float ganz = 8; using (var q = new Bitmap(1, 1)) using (var g = Graphics.FromImage(q)) for (int i = 0; i < n.Length; i++) { var t = s.leiste[i].Split('\t'); n[i] = g.MeasureString(t[0], a, 2000, k).Width; w[i] = g.MeasureString(t.Length > 1 ? t[1] : "", c, 2000, k).Width; ganz += n[i] + w[i] + 7 + 24; }
      var b = new Bitmap(Math.Max(1, (int)(ganz * m)), Math.Max(1, (int)(34 * m)), PixelFormat.Format32bppPArgb); using (var g = Graphics.FromImage(b)) { g.SmoothingMode = SmoothingMode.AntiAlias; g.ScaleTransform(m, m); float x = 6; for (int i = 0; i < n.Length; i++) { var t = s.leiste[i].Split('\t'); Setz(g, t[0], a, x + n[i] / 2, 8, s.farbe); x += n[i] + 7; if (t.Length > 1) Setz(g, t[1], c, x + w[i] / 2, 4, t.Length > 2 ? Color.FromArgb(255, 225, 77) : hell); x += w[i] + 12; if (i < n.Length - 1) Strich(g, s.farbe, 1.5f, x, 9, x, 24); x += 12; } } return b; } }
  public static void Los(string name) { SetProcessDPIAware(); programm = name; Sag("bereit"); var f = new Fenster(); var t = new Thread(delegate() { string l; while ((l = Console.In.ReadLine()) != null) try { Nimm(l); } catch { } Environment.Exit(0); }); t.IsBackground = true; t.Start(); Application.Run(); GC.KeepAlive(f); }
  public static void Bild(string datei, string zeilen, float m) { foreach (var l in zeilen.Split(';')) Nimm(l); string art = Environment.GetEnvironmentVariable("RAGEHUB_ART"); if (art == "marke") s.marke.Da(DateTime.UtcNow); using (var b = art == "marke" ? MaleMarke(s, m, s.marke.y > 0.4) : art == "leiste" ? MaleLeiste(s, m) : Male(s, s.kurs, m)) using (var h = new Bitmap(b.Width, b.Height)) using (var g = Graphics.FromImage(h)) { using (var p = new LinearGradientBrush(new Rectangle(0, 0, h.Width, h.Height), Color.FromArgb(150, 175, 200), Color.FromArgb(20, 24, 40), 0f)) g.FillRectangle(p, 0, 0, h.Width, h.Height); g.DrawImageUnscaled(b, 0, 0); h.Save(datei, ImageFormat.Png); } }
}
'@
`;
const b64 = t => Buffer.from(String(t ?? '').slice(0, 120)).toString('base64') || 'IA==', n = z => Number.isFinite(z) ? String(Math.round(z * 1000) / 1000) : '-', fein = z => String(Math.round(z * 1e5) / 1e5);
const zeileKurs = k => 'K ' + n(k), zeileMeldung = t => 'M ' + b64(t), zeileEingabe = name => 'F ' + (name ? b64(name) : '-');
const zeileEinstellung = o => `E ${TASTEN[o.taste] || 0} ${o.lage === 'unten' ? 1 : 0} ${/^#[0-9a-f]{6}$/i.test(o.farbe) ? o.farbe : '#ff8000'} ${o.liste !== o.taste && TASTEN[o.liste] || 0} ${o.stream === false ? 0 : 1} ${o.leisteOrt === 'mitte' ? 1 : 0}`;
// Marker in der Landschaft, Lage ab Bildmitte in Bildhöhen; ohne Angabe verschwindet er
const zeileMarke = p => p ? ['P', fein(p.x), fein(p.y), b64(p.art), b64(p.name), b64(p.weit)].join(' ') : 'P -', zeileLeiste = l => ['B', ...l.slice(0, 14).map(e => b64(e.join('\t')))].join(' ');
// Höchstens 200 Merker, neueste zuerst
const zeileListe = (merker, ziel) => ['L', ...merker.slice(0, 200).map(e => [b64(e.id), b64(e.name), b64([e.art, e.notiz, e.ort].filter(Boolean).join(' · ')), e.id === ziel ? 1 : 0, e.pos ? 1 : 0].join(','))].join(' ');
const zeileStand = z => ['Z', ['band', 'blick', 'quantum'].includes(z.art) ? z.art : 'text', b64(z.oben), b64(z.unten), n(z.ziel), n(z.x ?? 0), n(z.y ?? 0), n(z.fx), n(z.fy), z.bremsen === true ? 1 : 0, n(z.rechts), n(z.hoch), b64(z.weit), b64(z.name), b64(z.hinweis)].join(' ');
// Startet das Fenster. Liefert { schreib(zeile), ende() }, ruft melde('taste' | 'aufnahme' | 'bereit' | 'eingabe <Weg>' | 'notiz <Text>' | 'notizleer' | 'liste' | 'auswahl <Weg>' | 'wahl <Id>' | 'abwahl' | 'loesche <Id>')
function ueberlagere(melde, weg = () => {}, programm = 'StarCitizen') {
  // Der Code ist zu lang für die Befehlszeile, deshalb über eine Umgebungsvariable
  const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `Invoke-Expression ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($env:RAGEHUB_ANZEIGE))); [Fenster]::Los('${programm}')`], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'], env: { ...process.env, RAGEHUB_ANZEIGE: Buffer.from(CODE).toString('base64') } });
  let rest = '', vorbei = false; const fertig = () => { if (!vorbei) { vorbei = true; weg(); } }; p.stdin.on('error', () => {});
  p.stdout.setEncoding('latin1').on('data', d => { const z = (rest + d).split('\n'); rest = z.pop(); for (const l of z) if (l.trim()) melde(l.trim()); }); p.on('error', fertig); p.on('exit', fertig);
  return { schreib: z => { if (!vorbei && !p.stdin.writableNeedDrain) p.stdin.write(z + '\n'); }, ende: () => { vorbei = true; p.stdin.end(); } };
}
// Zeichnet nur in eine Datei, zum Ansehen ohne Spiel
const zeichneBild = (datei, zeilen, m = 1, art = '') => new Promise((gut, schlecht) => { const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `Invoke-Expression ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($env:RAGEHUB_ANZEIGE))); [Fenster]::Bild($env:RAGEHUB_DATEI, $env:RAGEHUB_ZEILEN, ${Number(m)})`], { windowsHide: true, env: { ...process.env, RAGEHUB_ANZEIGE: Buffer.from(CODE).toString('base64'), RAGEHUB_DATEI: datei, RAGEHUB_ZEILEN: zeilen.join(';'), RAGEHUB_ART: art } }); let f = ''; p.stderr.on('data', d => f += d); p.on('exit', c => c ? schlecht(Error(f.slice(0, 1500))) : gut()); });
module.exports = { ueberlagere, zeichneBild, zeileKurs, zeileMeldung, zeileEingabe, zeileListe, zeileEinstellung, zeileStand, zeileMarke, zeileLeiste, TASTEN, CODE };
