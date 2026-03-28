//=============================================================================
// TestActor - exercises all grammar constructs
//=============================================================================
class TestActor extends Actor
    native
    config(Game)
    dependson(OtherClass);

/* Block comment test */

#exec TEXTURE IMPORT NAME=TestTex FILE=Textures\Test.pcx GROUP=Skins

// Constants
const MaxItems = 32;
const DefaultName = "Unknown";

// Enums
enum ETeamIndex
{
    TEAM_Red,
    TEAM_Blue,
    TEAM_Green,
    TEAM_Gold
};

// Structs
struct native PointInfo
{
    var vector Location;
    var rotator Rotation;
    var float Timestamp;
};

// Variables
var int Health;
var(Display) string Description;
var config bool bEnabled;
var array<PointInfo> Waypoints;
var class<Actor> SpawnClass;
var PointInfo SavedPoints[16];
var transient editconst int InternalCounter;

// Replication
replication
{
    reliable if (Role == ROLE_Authority)
        Health, bEnabled;
    unreliable if (Role == ROLE_Authority)
        Description;
}

// Functions
static final function int Clamp(int V, int Min, int Max)
{
    if (V < Min)
        return Min;
    if (V > Max)
        return Max;
    return V;
}

event PostBeginPlay()
{
    local int i;
    local string Msg;

    Super.PostBeginPlay();

    for (i = 0; i < MaxItems; i++)
    {
        Waypoints[i].Location = vect(0,0,0);
    }

    Msg = "Initialized" $ " " $ string(MaxItems) $ " items";
    Log(Msg);
}

function bool TraceCheck(vector End, vector Start, optional out vector HitNormal)
{
    return Trace(End, Start, HitNormal) != None;
}

native function SetTimer(float Interval, bool bLoop);

exec function DebugHealth(int NewHealth)
{
    Health = Clamp(NewHealth, 0, 100);
    Log("Health set to" @ string(Health));
}

// State
auto state Idle
{
    ignores SeePlayer, HearNoise;

    function BeginState()
    {
        Log("Entering Idle state");
    }

    event Tick(float DeltaTime)
    {
        if (Health <= 0)
            GotoState('Dead');
    }

Begin:
    Sleep(1.0);
    Log("Idle tick");
    goto 'Begin';
}

state Dead
{
Begin:
    Log("Actor is dead");
}

// Defaultproperties
defaultproperties
{
    Health=100
    bEnabled=true
    Description="Test Actor"
    bHidden=false
}
