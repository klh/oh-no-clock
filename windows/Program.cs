using System;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Threading;
using Forms = System.Windows.Forms;

class Program {
    [StructLayout(LayoutKind.Sequential)]
    struct Bounds { public int Left,Top,Right,Bottom; }
    [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr h, out Bounds r);
    static HwndSource preview;
    static bool smoke;
    static void Report(string message) {
        if(smoke)File.AppendAllText("smoke.log",message+Environment.NewLine);
    }
    [STAThread] static void Main(string[] args) {
        var mode = args.Length==0 ? "/s" : args[0].ToLowerInvariant();
        if(mode.StartsWith("/c")) {
            if(MessageBox.Show("Oh No Clock by Threads. Plays silently and checks for new films. Open the project at threads.dk?", "Oh No Clock",MessageBoxButton.YesNo)==MessageBoxResult.Yes)
                System.Diagnostics.Process.Start("https://threads.dk/work/oh-no-clock/");
            return;
        }
        var app = new Application();
        Library.Load();
        smoke=mode=="/test";
        app.Startup+=async (sender,ev)=>{
            if(!smoke){_=Library.Monitor();return;}
            try{
                Library.TestDownload();
                await Library.Refresh();
                Report("Verified remote download and SHA-256");
                var w=new Window { Width=800,Height=510,Content=Stage() };
                w.Show();
                await System.Threading.Tasks.Task.Delay(20000);
                Report("Timeout");app.Shutdown(2);
            }catch(Exception ex){Report(ex.ToString());app.Shutdown(3);}
        };
        if(smoke){Environment.ExitCode=app.Run();return;}
        if(mode.StartsWith("/p")) {
            if(!long.TryParse(args.Length>1?args[1]:mode.Substring(2).TrimStart(':'),out long id)) return;
            var parent=new IntPtr(id);
            if(!GetClientRect(parent,out Bounds r)) return;
            preview=new HwndSource(new HwndSourceParameters("Oh No Clock",r.Right,r.Bottom){
                ParentWindow=parent, WindowStyle=0x50000000 });
            preview.RootVisual=Stage();
            preview.Disposed+=(s,e)=>app.Shutdown();
        } else {
            var origin=Forms.Cursor.Position;
            foreach(var screen in Forms.Screen.AllScreens) {
                var rect=screen.Bounds;
                var w=new Window { WindowStyle=WindowStyle.None, ShowInTaskbar=false, Topmost=true,
                    ResizeMode=ResizeMode.NoResize, Cursor=System.Windows.Input.Cursors.None,
                    Background=Brushes.Black, Content=Stage() };
                w.SourceInitialized+=(s,e)=>{
                    var matrix=PresentationSource.FromVisual(w).CompositionTarget.TransformFromDevice;
                    w.Left=rect.X*matrix.M11; w.Top=rect.Y*matrix.M22;
                    w.Width=rect.Width*matrix.M11; w.Height=rect.Height*matrix.M22;
                };
                w.KeyDown+=(s,e)=>app.Shutdown();
                w.MouseDown+=(s,e)=>app.Shutdown();
                w.MouseMove+=(s,e)=>{
                    var p=Forms.Cursor.Position;
                    if(Math.Abs(p.X-origin.X)+Math.Abs(p.Y-origin.Y)>6) app.Shutdown();
                };
                w.Show();
            }
        }
        app.Run();
    }

    static Grid Stage() {
        var video=new MediaElement {LoadedBehavior=MediaState.Manual, IsMuted=true, Stretch=Stretch.Uniform};
        var text=new TextBlock {FontFamily=new FontFamily("Arial"),FontSize=180,FontWeight=FontWeights.Bold};
        var panel=new Grid();
        var face=new Grid();
        face.Children.Add(panel);
        face.Children.Add(new Viewbox {Child=text,Width=870});
        var clock=new Viewbox {Child=new Grid {Width=1000,Height=500}};
        ((Grid)clock.Child).Children.Add(face);
        var layer=new Grid();
        layer.Children.Add(clock);
        var root=new Grid {Background=Brushes.Black,ClipToBounds=true};
        root.Children.Add(video);
        root.Children.Add(layer);
        var inks=new[]{Color.FromRgb(245,50,28),Color.FromRgb(25,73,237),Color.FromRgb(213,32,54)};
        var white=new SolidColorBrush(Color.FromRgb(255,253,246));
        var timer=new DispatcherTimer {Interval=TimeSpan.FromMilliseconds(33)};
        Film selected=null;
        var watch=new System.Diagnostics.Stopwatch();
        int cycle=(int)(DateTimeOffset.UtcNow.ToUnixTimeSeconds()/10), index=0, last=-1;
        var random=new Random();
        var remaining=new System.Collections.Generic.List<Film>();
        string signature=null;
        bool playing=false, ready=false;
        double peakPosition=0;
        int decodedWidth=0;
        void Count() {
            var now=DateTime.Now;
            var items=Library.Current;
            string key=string.Join(",",items.Select(f=>f.sha256));
            if(remaining.Count==0 || key!=signature){
                signature=key;
                remaining=items.ToList();
            }
            var pool=remaining.Where(f=>f.scene!=selected?.scene).ToList();
            if(pool.Count==0)pool=remaining;
            selected=smoke?items[0]:pool[random.Next(pool.Count)];
            remaining.Remove(selected);
            index=cycle;
            last=-1;
            ready=playing=false;
            peakPosition=0; decodedWidth=0;
            layer.Visibility=Visibility.Visible;
            layer.Clip=null;
            text.Text=now.ToString("HH':'mm':'ss");
            video.Visibility=Visibility.Hidden;
            video.Source=new Uri(selected.FilePath);
            video.Play(); video.Pause();
            watch.Restart();
        }
        video.MediaOpened+=(s,e)=>{ready=true;decodedWidth=video.NaturalVideoWidth;Report("Opened "+video.NaturalVideoWidth+"x"+video.NaturalVideoHeight);};
        video.MediaEnded+=(s,e)=>{
            if(!playing)return;
            // WPF can reset position and dimensions when MediaEnded is raised.
            peakPosition=Math.Max(peakPosition,video.Position.TotalSeconds);
            bool valid=decodedWidth>0 && peakPosition>=selected.seconds-0.5 && watch.Elapsed.TotalSeconds>=selected.seconds-0.2;
            Report("Played through "+peakPosition+" at MediaEnded after "+watch.Elapsed.TotalSeconds+" seconds");
            cycle++; Count();
            Report("Clock resumed "+text.Text);
            if(smoke)Application.Current.Shutdown(valid?0:5);
        };
        video.MediaFailed+=(s,e)=>{Report(e.ErrorException.ToString());if(smoke) Application.Current.Shutdown(4);ready=playing=false;layer.Visibility=Visibility.Visible;};
        timer.Tick+=(s,e)=>{
            if(playing){
                if(smoke)peakPosition=Math.Max(peakPosition,video.Position.TotalSeconds);
                return;
            }
            var now=DateTime.Now;
            int part=(int)watch.Elapsed.TotalSeconds;
            if(part>=5 && ready) {
                playing=true; watch.Restart();
                video.Visibility=Visibility.Visible;
                video.Play();
                layer.Visibility=Visibility.Hidden;
                return;
            }
            if(part>=10) {cycle++;Count();return;}
            if(last!=now.Second) {
                last=now.Second;
                var ink=new SolidColorBrush(inks[index%3]);
                text.Text=now.ToString("HH':'mm':'ss");
                text.Foreground=now.Second%2==0?white:ink;
                panel.Background=now.Second%2==0?ink:white;
                layer.Background=panel.Background;
            }
            double p=part==0?1:1-Math.Pow(1-Math.Min(1,now.Millisecond/245.0),3);
            double width=root.ActualWidth,height=root.ActualHeight;
            int direction=(part+3+2*(cycle%2))%4;
            panel.Background=null;
            root.Background=text.Foreground;
            layer.Clip=new RectangleGeometry(new Rect(direction==2?width*(1-p):0,direction==1?height*(1-p):0,
                direction%2==0?width*p:width,direction%2==0?height:height*p));
            video.Visibility=playing?Visibility.Visible:Visibility.Hidden;
        };
        root.Loaded+=(s,e)=>{Count();timer.Start();};
        root.Unloaded+=(s,e)=>{timer.Stop();video.Close();};
        return root;
    }
}
