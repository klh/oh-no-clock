using System;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

sealed class Film {
    public string id { get; set; }
    public string sha256 { get; set; }
    public double seconds { get; set; }
    public string scene { get; set; }
    public string FilePath => Path.Combine(Library.Root,sha256+".mp4");
}
static class Library {
    public static readonly string Root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"OhNoClock","films");
    static readonly string list=Path.Combine(Root,"films.json");
    static readonly HttpClient client=new HttpClient(new HttpClientHandler{AllowAutoRedirect=false}) {
        BaseAddress=new Uri("https://klh.github.io/oh-no-clock/"),
        Timeout=TimeSpan.FromSeconds(60),MaxResponseContentBufferSize=32*1024*1024
    };
    public static Film[] Current {get; private set;}
    static Film[] Parse(string json) {
        if(json.Length>65536)throw new InvalidDataException();
        var rows=new JavaScriptSerializer().Deserialize<Film[]>(json);
        if(rows.Length>100 || rows.Length<3 || rows.Select(f=>f.sha256).Distinct().Count()!=rows.Length || rows.Any(f=>string.IsNullOrEmpty(f.scene) || !Regex.IsMatch(f.id,@"\A[a-z0-9][a-z0-9_-]{0,47}\z") ||
            !Regex.IsMatch(f.sha256,@"\A[a-f0-9]{64}\z") || !(f.seconds>=5 && f.seconds<=30)))throw new InvalidDataException();
        return rows;
    }
    static string Hash(Stream stream) {
        using(var sha=SHA256.Create())return BitConverter.ToString(sha.ComputeHash(stream)).Replace("-","").ToLowerInvariant();
    }
    static bool Valid(Film f) {
        if(!File.Exists(f.FilePath))return false;
        using(var stream=File.OpenRead(f.FilePath))return Hash(stream)==f.sha256;
    }
    static void Store(string path,byte[] data) {
        var temp=path+"."+Guid.NewGuid()+".tmp";
        try {
            File.WriteAllBytes(temp,data);
            if(File.Exists(path))File.Replace(temp,path,null);
            else File.Move(temp,path);
        } finally {File.Delete(temp);}
    }
    static void Save(Film f,Stream source){
        if(Hash(source)!=f.sha256)throw new InvalidDataException("Incorrect film digest");
        source.Position=0;
        using(var bytes=new MemoryStream()){source.CopyTo(bytes);Store(f.FilePath,bytes.ToArray());}
    }
    public static void Load(){
        Directory.CreateDirectory(Root);
        var assembly=typeof(Library).Assembly;
        using(var reader=new StreamReader(assembly.GetManifestResourceStream("films.json")))Current=Parse(reader.ReadToEnd());
        foreach(var f in Current)if(!Valid(f))using(var stream=assembly.GetManifestResourceStream(f.id+".mp4"))Save(f,stream);
        try {
            var cached=Parse(File.ReadAllText(list));
            if(cached.All(Valid))Current=cached;
        }catch(Exception){ /* Fall back to the embedded set. */ }
    }
    public static void TestDownload(){ if(Environment.GetEnvironmentVariable("GITHUB_ACTIONS")=="true")File.Delete(Current[0].FilePath); }
    public static async Task Refresh(){
        var json=await client.GetStringAsync("films.json?hour="+DateTimeOffset.UtcNow.ToUnixTimeSeconds()/3600);
        var films=Parse(json);
        foreach(var f in films) {
            if(Valid(f))continue;
            var bytes=await client.GetByteArrayAsync("films/"+f.id+".mp4?v="+f.sha256);
            using(var src=new MemoryStream(bytes))Save(f,src);
        }
        Store(list,System.Text.Encoding.UTF8.GetBytes(json));
        Current=films;
    }
    public static async Task Monitor(){
        while(true){
            try {await Refresh();} catch(Exception){ /* Keep playing the last complete set. */ }
            await Task.Delay(TimeSpan.FromHours(1));
        }
    }
}
